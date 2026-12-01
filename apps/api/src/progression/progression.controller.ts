import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Put, Req, UseGuards, Version } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { JwtAuthGuard } from '../identity/jwt-auth.guard';
import {
  AckClaimDto,
  ackClaimSchema,
  ProgressionSnapshotDto,
  progressionSnapshotSchema,
  RequestClaimDto,
  RequestTitleDto,
  requestTitleSchema,
  type RequestTitleInput,
  requestClaimSchema,
  type AckClaimInput,
  type ProgressionSnapshotInput,
  type RequestClaimInput,
} from './dto/progression.dto';
import { ProgressionService } from './progression.service';

interface AuthedRequest {
  user: { id: string; sessionId: string };
}

@ApiTags('progression')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller({ path: 'progression', version: '1' })
export class ProgressionController {
  constructor(private readonly progression: ProgressionService) {}

  /** The launcher publishes its stats, quests and shop state here. */
  @Put()
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiBody({ type: ProgressionSnapshotDto })
  publish(@Body(new ZodValidationPipe<ProgressionSnapshotInput>(progressionSnapshotSchema)) body: ProgressionSnapshotInput, @Req() req: AuthedRequest) {
    return this.progression.publish(req.user.id, body);
  }

  @Get()
  @Version('1')
  get(@Req() req: AuthedRequest) {
    return this.progression.get(req.user.id);
  }

  /** Web dashboard: ask the launcher to claim a completed quest. */
  @Post('claims')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiBody({ type: RequestClaimDto })
  requestClaim(@Body(new ZodValidationPipe<RequestClaimInput>(requestClaimSchema)) body: RequestClaimInput, @Req() req: AuthedRequest) {
    return this.progression.requestClaim(req.user.id, body.questId);
  }

  /** Web dashboard: ask the launcher to equip or remove a title. */
  @Post('title')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiBody({ type: RequestTitleDto })
  requestTitle(@Body(new ZodValidationPipe<RequestTitleInput>(requestTitleSchema)) body: RequestTitleInput, @Req() req: AuthedRequest) {
    return this.progression.requestTitle(req.user.id, body.titleId);
  }

  /** Launcher: claims waiting to be applied. */
  @Get('claims/pending')
  @Version('1')
  pending(@Req() req: AuthedRequest) {
    return this.progression.pending(req.user.id);
  }

  @Post('claims/:id/ack')
  @Version('1')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBody({ type: AckClaimDto })
  async ack(@Param('id', ParseUUIDPipe) id: string, @Body(new ZodValidationPipe<AckClaimInput>(ackClaimSchema)) body: AckClaimInput, @Req() req: AuthedRequest): Promise<void> {
    await this.progression.acknowledge(req.user.id, id, body.ok);
  }
}
