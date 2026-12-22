import {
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
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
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
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('auth/login')
  @HttpCode(200)
  @UseGuards(AuthGuard('local'))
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
  @UseGuards(JwtAuthGuard)
  resendVerification(@CurrentUser() user: AuthUser) {
    return this.auth.resendVerification(user.id);
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.id);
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
