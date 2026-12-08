import {
  Body,
  CanActivate,
  Controller,
  Get,
  HttpCode,
  Injectable,
  NotImplementedException,
  Post,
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

@ApiTags('auth')
@Controller()
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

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
  @UseGuards(GoogleConfiguredGuard, AuthGuard('google'))
  async googleCallback(@Req() req: Request, @Res() res: Response) {
    const { tokens } = await this.auth.session(req.user as User);
    const web = (this.config.get<string>('CORS_ORIGIN') ?? 'http://localhost:5173').split(',')[0];
    res.redirect(`${web}/dang-nhap#access=${tokens.accessToken}&refresh=${tokens.refreshToken}`);
  }
}
