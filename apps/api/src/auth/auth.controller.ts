import {
  BadRequestException,
  Body,
  CanActivate,
  Controller,
  Get,
  HttpCode,
  Injectable,
  NotImplementedException,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { SkipThrottle, Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import type { User } from '@prisma/client';
import type { Request, Response } from 'express';
import { AuthUser, CurrentUser, JwtAuthGuard } from '../common/auth';
import { AuthService } from './auth.service';
import { LoginDto, RefreshDto, RegisterDto } from './dto';

@Injectable()
class GoogleConfiguredGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}
  canActivate() {
    if (!this.config.get('GOOGLE_CLIENT_ID')) {
      throw new NotImplementedException('Google sign-in is not configured yet');
    }
    return true;
  }
}

/** On the callback, a refused consent or a failed profile check reaches the handler as no user. */
@Injectable()
class GoogleCallbackGuard extends AuthGuard('google') {
  handleRequest<T>(_err: unknown, user: T): T {
    return (user || null) as T;
  }
}

@ApiTags('auth')
@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('auth/register')
  @UseGuards(ThrottlerGuard)
  @Throttle({ ip: { limit: 5, ttl: 15 * 60_000 } })
  @SkipThrottle({ account: true })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('auth/login')
  @HttpCode(200)
  // Throttle first, so failed attempts (401 from the local strategy) still count.
  @UseGuards(ThrottlerGuard, AuthGuard('local'))
  login(@Body() _dto: LoginDto, @Req() req: Request) {
    return this.auth.session(req.user as User);
  }

  @Post('auth/refresh')
  @HttpCode(200)
  refresh(@Body() dto: RefreshDto) {
    return this.auth.refresh(dto.refreshToken);
  }

  @Post('auth/logout')
  @HttpCode(200)
  logout(@Body() dto: RefreshDto) {
    return this.auth.logout(dto.refreshToken);
  }

  /** The emailed link. Lands on the web app with ?emailVerified=1 (or 0 when the link is bad). */
  @Get('auth/verify-email')
  async verifyEmail(@Query('token') token: string, @Res() res: Response) {
    const ok = await this.auth.verifyEmail(String(token ?? '')).then(
      () => 1,
      () => 0,
    );
    res.redirect(`${this.auth.webUrl}/?emailVerified=${ok}`);
  }

  @Post('auth/resend-verification')
  @HttpCode(200)
  @ApiBearerAuth()
  // After JwtAuthGuard, so the account throttler counts per user: caps mail to one address.
  @UseGuards(JwtAuthGuard, ThrottlerGuard)
  @Throttle({ account: { limit: 3, ttl: 60 * 60_000 } })
  @SkipThrottle({ ip: true })
  resendVerification(@CurrentUser() user: AuthUser) {
    return this.auth.resendVerification(user.id);
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.id);
  }

  /** multipart/form-data with the image in `file` (max 5 MB). Returns the updated user. */
  @Post('me/avatar')
  @HttpCode(200)
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }))
  avatar(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: { buffer: Buffer; mimetype: string } | undefined,
  ) {
    if (!file) throw new BadRequestException('Missing file field "file"');
    return this.auth.updateAvatar(user.id, file);
  }

  @Get('auth/google')
  @UseGuards(GoogleConfiguredGuard, AuthGuard('google'))
  google() {
    // Passport redirects to Google.
  }

  /** Redirects to the web app with tokens in the URL fragment (never sent to servers). */
  @Get('auth/google/callback')
  @UseGuards(GoogleConfiguredGuard, GoogleCallbackGuard)
  async googleCallback(@Req() req: Request, @Res() res: Response) {
    if (!req.user) return res.redirect(`${this.auth.webUrl}/dang-nhap?error=google`);
    const { tokens } = await this.auth.session(req.user as User);
    res.redirect(
      `${this.auth.webUrl}/dang-nhap#access=${tokens.accessToken}&refresh=${tokens.refreshToken}`,
    );
  }
}
