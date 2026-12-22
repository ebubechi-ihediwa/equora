import { Body, Controller, ForbiddenException, Get, HttpCode, Post, Req, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { CookieOptions, Request, Response } from 'express';
import type { AuthUser } from '@equora/shared';
import { AppConfig } from '../config/app-config.service.js';
import { CurrentUser, Public } from '../common/decorators/index.js';
import { AuthService, type Session } from './auth.service.js';
import { LoginDto, RegisterDto } from './dto/auth.dto.js';

export const REFRESH_COOKIE = 'eq_rt';
const AUTH_THROTTLE = { default: { limit: 10, ttl: 60_000 } };

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService, private readonly config: AppConfig) {}

  @Public() @Throttle(AUTH_THROTTLE) @Post('register')
  async register(@Body() dto: RegisterDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.respond(res, await this.auth.register(dto, req.headers['user-agent']));
  }

  @Public() @Throttle(AUTH_THROTTLE) @HttpCode(200) @Post('login')
  async login(@Body() dto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.respond(res, await this.auth.login(dto, req.headers['user-agent']));
  }

  @Public() @Throttle(AUTH_THROTTLE) @HttpCode(200) @Post('refresh')
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    this.requireClientHeader(req);
    return this.respond(res, await this.auth.refresh(req.cookies?.[REFRESH_COOKIE], req.headers['user-agent']));
  }

  @Public() @HttpCode(204) @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    this.requireClientHeader(req);
    await this.auth.logout(req.cookies?.[REFRESH_COOKIE]);
    res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user.id);
  }

  /**
   * CSRF defence for cookie-authenticated endpoints: a custom header forces a CORS preflight,
   * which only our allow-listed origins pass.
   */
  private requireClientHeader(req: Request): void {
    if (req.headers['x-equora-client'] !== 'web') {
      throw new ForbiddenException({ code: 'CSRF_CHECK_FAILED', message: 'Missing client header.' });
    }
  }

  private cookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.config.get('COOKIE_SECURE'),
      sameSite: this.config.get('COOKIE_SAMESITE'),
      path: '/api/v1/auth',
    };
  }

  private respond(res: Response, s: Session) {
    res.cookie(REFRESH_COOKIE, s.refreshToken, { ...this.cookieOptions(), expires: s.refreshExpiresAt });
    return { accessToken: s.accessToken, expiresIn: s.expiresIn, user: s.user };
  }
}
