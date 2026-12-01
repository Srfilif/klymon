import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Post, Req, UseGuards, Version } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AccountService } from './account.service';
import {
  AccountActionDto,
  accountActionSchema,
  ChangeEmailDto,
  changeEmailSchema,
  DeleteAccountDto,
  deleteAccountSchema,
  EnableTwoFactorDto,
  enableTwoFactorSchema,
  TwoFactorActionDto,
  twoFactorActionSchema,
  type AccountActionInput,
  type ChangeEmailInput,
  type DeleteAccountInput,
  type EnableTwoFactorInput,
  type TwoFactorActionInput,
} from './dto/security.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { MfaService } from './mfa.service';

interface AuthedRequest {
  user: { id: string; sessionId: string };
}

/** Everything the dashboard's "Security" page needs, behind one controller. */
@ApiTags('security')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller({ path: 'auth', version: '1' })
export class SecurityController {
  constructor(
    private readonly account: AccountService,
    private readonly mfa: MfaService,
  ) {}

  @Get('security')
  @Version('1')
  overview(@Req() req: AuthedRequest) {
    return this.account.overview(req.user.id);
  }

  @Post('email/change')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiBody({ type: ChangeEmailDto })
  changeEmail(@Body(new ZodValidationPipe<ChangeEmailInput>(changeEmailSchema)) body: ChangeEmailInput, @Req() req: AuthedRequest) {
    return this.account.requestEmailChange(req.user.id, body.newEmail, body.password, body.code);
  }

  @Delete('email/change')
  @Version('1')
  @HttpCode(HttpStatus.NO_CONTENT)
  async cancelEmailChange(@Req() req: AuthedRequest): Promise<void> {
    await this.account.cancelEmailChange(req.user.id);
  }

  @Post('2fa/setup')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  twoFactorSetup(@Req() req: AuthedRequest) {
    return this.mfa.beginSetup(req.user.id);
  }

  @Post('2fa/enable')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiBody({ type: EnableTwoFactorDto })
  twoFactorEnable(
    @Body(new ZodValidationPipe<EnableTwoFactorInput>(enableTwoFactorSchema)) body: EnableTwoFactorInput,
    @Req() req: AuthedRequest,
  ) {
    return this.mfa.enable(req.user.id, body.code);
  }

  @Post('2fa/disable')
  @Version('1')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiBody({ type: TwoFactorActionDto })
  async twoFactorDisable(
    @Body(new ZodValidationPipe<TwoFactorActionInput>(twoFactorActionSchema)) body: TwoFactorActionInput,
    @Req() req: AuthedRequest,
  ): Promise<void> {
    await this.mfa.disable(req.user.id, body.password, body.code);
  }

  @Post('2fa/recovery-codes')
  @Version('1')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiBody({ type: TwoFactorActionDto })
  recoveryCodes(
    @Body(new ZodValidationPipe<TwoFactorActionInput>(twoFactorActionSchema)) body: TwoFactorActionInput,
    @Req() req: AuthedRequest,
  ) {
    return this.mfa.regenerateRecoveryCodes(req.user.id, body.password, body.code);
  }

  @Post('account/disable')
  @Version('1')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiBody({ type: AccountActionDto })
  async disableAccount(
    @Body(new ZodValidationPipe<AccountActionInput>(accountActionSchema)) body: AccountActionInput,
    @Req() req: AuthedRequest,
  ): Promise<void> {
    await this.account.disable(req.user.id, body.password, body.code);
  }

  @Post('account/delete')
  @Version('1')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @ApiBody({ type: DeleteAccountDto })
  async deleteAccount(
    @Body(new ZodValidationPipe<DeleteAccountInput>(deleteAccountSchema)) body: DeleteAccountInput,
    @Req() req: AuthedRequest,
  ): Promise<void> {
    await this.account.remove(req.user.id, body);
  }
}
