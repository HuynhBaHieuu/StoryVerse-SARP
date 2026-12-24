import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { MailService } from './mail.service';
import { GoogleStrategy, JwtStrategy, LocalStrategy } from './strategies';

@Module({
  imports: [
    PassportModule,
    // Only routes with ThrottlerGuard count. Limits per route live on AuthController.
    // ponytail: in-memory counters, per API process; move to Redis storage when running >1 instance.
    ThrottlerModule.forRoot([
      { name: 'ip', ttl: 60_000, limit: 20 },
      {
        name: 'account',
        ttl: 60_000,
        limit: 5,
        // Signed-in: the user. Login: the email typed (so one account can't be brute-forced
        // from many IPs). Falls back to the IP.
        getTracker: (req) =>
          req.user?.id ||
          (typeof req.body?.email === 'string' && req.body.email.trim().toLowerCase()) ||
          req.ip,
      },
    ]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        signOptions: { expiresIn: config.get('JWT_ACCESS_TTL') ?? '15m' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, MailService, JwtStrategy, LocalStrategy, GoogleStrategy],
})
export class AuthModule {}
