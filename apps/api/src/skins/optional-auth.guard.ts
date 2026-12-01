import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AccessPayload } from '../identity/jwt-auth.guard';

/** Like JwtAuthGuard, but anonymous callers pass through: `request.user` is set only for a valid Bearer token. */
@Injectable()
export class OptionalAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{ headers: Record<string, string | undefined>; user?: { id: string; sessionId: string } }>();
    const [scheme, token] = (request.headers.authorization ?? '').split(' ');
    if (scheme?.toLowerCase() === 'bearer' && token) {
      try {
        const payload = await this.jwt.verifyAsync<AccessPayload>(token);
        if (payload.type === 'access' && payload.sub && payload.sid) request.user = { id: payload.sub, sessionId: payload.sid };
      } catch {
        // An invalid token downgrades to anonymous instead of failing a public route.
      }
    }
    return true;
  }
}
