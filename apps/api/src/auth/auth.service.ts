import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotImplementedException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { User } from '@prisma/client';
import type { AuthResponse, AuthTokens } from '@storyverse/shared';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'node:crypto';
import { parseCloudinaryUrl, uploadImage } from '../common/cloudinary';
import { toUserDto } from '../common/mappers';
import { PrismaService } from '../prisma/prisma.service';
import type { RegisterDto } from './dto';
import { MailService } from './mail.service';
import { verifyEmailMail } from './verify-email.mail';

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

const BCRYPT_ROUNDS = 12;
/** Checked when there is no password to check, so an unknown email takes as long as a wrong password. */
const DUMMY_HASH = bcrypt.hash('storyverse-no-such-account', BCRYPT_ROUNDS);

@Injectable()
export class AuthService {
  private readonly log = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly mail: MailService,
  ) {}

  /** First CORS origin: where the web app lives. */
  get webUrl() {
    return (this.config.get<string>('CORS_ORIGIN') ?? 'http://localhost:5173').split(',')[0];
  }

  /** Own key, so a mailed link can never pass as an access token (or the other way round). */
  private get verifySecret() {
    return `${this.config.getOrThrow<string>('JWT_ACCESS_SECRET')}:verify-email`;
  }

  async register(dto: RegisterDto): Promise<AuthResponse> {
    if (await this.prisma.user.findUnique({ where: { email: dto.email } })) {
      throw new ConflictException('Email already registered');
    }
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        displayName: dto.displayName,
        passwordHash: await bcrypt.hash(dto.password, BCRYPT_ROUNDS),
      },
    });
    // Not awaited: a slow or failing SMTP server must not block sign-up; the user can resend.
    this.sendVerification(user).catch((e) => this.log.error(`Verification mail failed: ${e}`));
    return this.session(user);
  }

  /** Used by the local strategy. */
  async validateCredentials(email: string, password: string): Promise<User | null> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    // Always run bcrypt: returning early would let response time reveal which emails have accounts.
    const ok = await bcrypt.compare(password, user?.passwordHash ?? (await DUMMY_HASH));
    if (!ok || !user?.passwordHash) return null;
    // Hashes from a lower cost check faster than the dummy one: upgrade them while we know the
    // password. Not awaited, so a failure here never blocks the sign-in.
    if (bcrypt.getRounds(user.passwordHash) < BCRYPT_ROUNDS) {
      bcrypt
        .hash(password, BCRYPT_ROUNDS)
        .then((passwordHash) =>
          this.prisma.user.update({ where: { id: user.id }, data: { passwordHash } }),
        )
        .catch((e) => this.log.error(`Password rehash failed: ${e}`));
    }
    return user;
  }

  async session(user: User): Promise<AuthResponse> {
    return { user: toUserDto(user), tokens: await this.issueTokens(user) };
  }

  /** Rotates the refresh token. Reusing a revoked token revokes every session of that user. */
  async refresh(refreshToken: string): Promise<AuthResponse> {
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(refreshToken) },
      include: { user: true },
    });
    if (!stored) throw new UnauthorizedException('Invalid refresh token');
    if (stored.revokedAt) {
      await this.revokeAll(stored.userId);
      throw new UnauthorizedException('Refresh token reused');
    }
    if (stored.expiresAt < new Date()) throw new UnauthorizedException('Refresh token expired');
    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });
    return this.session(stored.user);
  }

  async logout(refreshToken: string) {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: sha256(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { loggedOut: true };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();
    return toUserDto(user);
  }

  async sendVerification(user: User) {
    const token = await this.jwt.signAsync(
      { sub: user.id, email: user.email },
      { secret: this.verifySecret, expiresIn: '24h' },
    );
    const apiUrl =
      this.config.get<string>('API_PUBLIC_URL') ||
      `http://localhost:${this.config.get('API_PORT') ?? 3000}/api`;
    const link = `${apiUrl}/auth/verify-email?token=${token}`;
    const { subject, html, text } = verifyEmailMail(user.displayName, user.email, link);
    await this.mail.send(user.email, subject, html, text);
  }

  async resendVerification(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();
    if (user.emailVerifiedAt) throw new BadRequestException('Email already verified');
    await this.sendVerification(user);
    return { sent: true };
  }

  /** Throws on a bad or expired token. Verifying twice is fine. */
  async verifyEmail(token: string) {
    const payload = await this.jwt
      .verifyAsync<{ sub: string; email: string }>(token, { secret: this.verifySecret })
      .catch(() => {
        throw new BadRequestException('Invalid or expired verification link');
      });
    // Matching the email too voids links sent to an address the account no longer uses.
    const { count } = await this.prisma.user.updateMany({
      where: { id: payload.sub, email: payload.email },
      data: { emailVerifiedAt: new Date() },
    });
    if (!count) throw new BadRequestException('Invalid or expired verification link');
  }

  /** Stores the image on Cloudinary as a 400×400 WebP (one per user, replaced on re-upload). */
  async updateAvatar(userId: string, file: { buffer: Buffer; mimetype: string }) {
    const cfg = parseCloudinaryUrl(this.config.get<string>('CLOUDINARY_URL'));
    if (!cfg) throw new NotImplementedException('Image upload is not configured (CLOUDINARY_URL)');
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) {
      throw new BadRequestException('Avatar must be a JPEG, PNG, WebP or GIF image');
    }
    const url = await uploadImage(
      cfg,
      new Blob([new Uint8Array(file.buffer)], { type: file.mimetype }),
      `storyverse/avatars/${userId}`,
      { transformation: 'c_fill,g_face,w_400,h_400', format: 'webp' },
    ).catch((e: Error & { status?: number }) => {
      // 400: Cloudinary could not read it as an image. Anything else is on our side or theirs.
      if (e.status === 400) throw new BadRequestException(`Invalid image: ${e.message}`);
      this.log.error(`Cloudinary upload failed: ${e.message}`);
      throw new BadGatewayException('Image upload failed');
    });
    const user = await this.prisma.user.update({ where: { id: userId }, data: { avatarUrl: url } });
    return toUserDto(user);
  }

  /** Google profile (email verified by Google) → existing or new user, marked verified. */
  async upsertGoogleUser(googleId: string, email: string, displayName: string, avatarUrl?: string) {
    email = email.trim().toLowerCase();
    const existing = await this.prisma.user.findFirst({ where: { OR: [{ googleId }, { email }] } });
    if (existing) {
      // An unverified password account may have been registered by someone else with this
      // address: Google proves who owns the email, so their password and sessions must go.
      const squatted = !existing.emailVerifiedAt && !!existing.passwordHash;
      const user = await this.prisma.user.update({
        where: { id: existing.id },
        data: {
          googleId,
          emailVerifiedAt: existing.emailVerifiedAt ?? new Date(),
          ...(squatted && { passwordHash: null, displayName }),
        },
      });
      if (squatted) await this.revokeAll(existing.id);
      return user;
    }
    return this.prisma.user.create({
      data: { googleId, email, displayName, avatarUrl, emailVerifiedAt: new Date() },
    });
  }

  private revokeAll(userId: string) {
    return this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async issueTokens(user: User): Promise<AuthTokens> {
    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
    const refreshToken = randomBytes(48).toString('base64url');
    const days = Number(this.config.get('JWT_REFRESH_TTL_DAYS') ?? 7);
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256(refreshToken),
        expiresAt: new Date(Date.now() + days * 86_400_000),
      },
    });
    return { accessToken, refreshToken };
  }
}
