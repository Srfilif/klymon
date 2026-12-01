import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query, Req, UseGuards, Version } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { JwtAuthGuard } from '../identity/jwt-auth.guard';
import { Throttle } from '@nestjs/throttler';
import { AwardBatchDto, awardBatchSchema, type AwardBatchInput } from './dto/award.dto';
import { WalletHistoryDto, walletHistorySchema, type WalletHistoryInput } from './dto/wallet-history.dto';
import { WalletService } from './wallet.service';

interface AuthedRequest {
  user: { id: string; sessionId: string };
}

@ApiTags('wallet')
@Controller({ path: 'wallet', version: '1' })
export class WalletController {
  constructor(private readonly wallet: WalletService) {}

  @Get()
  @Version('1')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  balance(@Req() req: AuthedRequest) {
    return this.wallet.getBalance(req.user.id);
  }

  /** Launcher: reports what the player earned. Server caps and dedupes. */
  @Post('awards')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiBody({ type: AwardBatchDto })
  awards(@Body(new ZodValidationPipe<AwardBatchInput>(awardBatchSchema)) body: AwardBatchInput, @Req() req: AuthedRequest) {
    return this.wallet.awardBatch(req.user.id, body.entries);
  }

  @Get('transactions')
  @Version('1')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiQuery({ type: WalletHistoryDto })
  history(
    @Query(new ZodValidationPipe<WalletHistoryInput>(walletHistorySchema)) query: WalletHistoryInput,
    @Req() req: AuthedRequest,
  ) {
    return this.wallet.history(req.user.id, query.limit);
  }
}
