import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, Req, UseGuards, Version } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { JwtAuthGuard } from '../identity/jwt-auth.guard';
import { ListSessionsDto, listSessionsSchema, ReportSessionsDto, reportSessionsSchema, type ListSessionsInput, type ReportSessionsInput } from './play.dto';
import { PlayService } from './play.service';

interface AuthedRequest {
  user: { id: string; sessionId: string };
}

@ApiTags('play')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller({ path: 'play-sessions', version: '1' })
export class PlayController {
  constructor(private readonly play: PlayService) {}

  /** Launcher: reports finished sessions (idempotent by id). */
  @Post()
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiBody({ type: ReportSessionsDto })
  report(@Body(new ZodValidationPipe<ReportSessionsInput>(reportSessionsSchema)) body: ReportSessionsInput, @Req() req: AuthedRequest) {
    return this.play.report(req.user.id, body.sessions);
  }

  /** Per-account totals plus the latest sessions. */
  @Get()
  @Version('1')
  @ApiQuery({ type: ListSessionsDto })
  overview(@Query(new ZodValidationPipe<ListSessionsInput>(listSessionsSchema)) query: ListSessionsInput, @Req() req: AuthedRequest) {
    return this.play.overview(req.user.id, query.limit);
  }
}
