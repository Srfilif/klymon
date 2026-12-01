import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { SecretCipher } from './mfa/secret-cipher';
import { generateTotpSecret, otpauthUrl, verifyTotp } from './mfa/totp';
import { UsersService } from './users.service';

export const RECOVERY_CODE_COUNT = 10;

export interface TwoFactorStatus {
  enabled: boolean;
  /** True while a secret exists but the first code has not been confirmed yet. */
  setupPending: boolean;
  recoveryCodesLeft: number;
}

export interface TwoFactorSetup {
  secret: string;
  otpauthUrl: string;
}

function hashCode(code: string): string {
  return createHash('sha256').update(code.trim().toLowerCase().replace(/[\s-]+/gu, ''), 'utf8').digest('hex');
}

function newRecoveryCode(): string {
  const raw = randomBytes(5).toString('hex');
  return `${raw.slice(0, 5)}-${raw.slice(5)}`;
}

/**
 * Two-factor lifecycle (TOTP + single-use recovery codes). Every state change
 * needs the account password, and removal also needs a live code, so a stolen
 * session alone cannot weaken the account.
 */
@Injectable()
export class MfaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly cipher: SecretCipher,
  ) {}

  async status(userId: string): Promise<TwoFactorStatus> {
    const [user, left] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId }, select: { totpSecretEnc: true, totpEnabledAt: true } }),
      this.prisma.recoveryCode.count({ where: { userId, usedAt: null } }),
    ]);
    const enabled = Boolean(user?.totpEnabledAt);
    return { enabled, setupPending: Boolean(user?.totpSecretEnc) && !enabled, recoveryCodesLeft: enabled ? left : 0 };
  }

  async beginSetup(userId: string): Promise<TwoFactorSetup> {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { email: true, totpEnabledAt: true } });
    if (!user) throw new UnauthorizedException('Account not found.');
    if (user.totpEnabledAt) throw new ConflictException('Two-factor authentication is already enabled.');
    const secret = generateTotpSecret();
    await this.prisma.user.update({ where: { id: userId }, data: { totpSecretEnc: this.cipher.encrypt(secret) } });
    return { secret, otpauthUrl: otpauthUrl(secret, user.email) };
  }

  /** Confirms the first code, switches 2FA on and returns the one-time recovery codes. */
  async enable(userId: string, code: string): Promise<{ recoveryCodes: string[] }> {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { totpSecretEnc: true, totpEnabledAt: true } });
    if (!user?.totpSecretEnc) throw new ConflictException('Start the setup first.');
    if (user.totpEnabledAt) throw new ConflictException('Two-factor authentication is already enabled.');
    if (!verifyTotp(this.cipher.decrypt(user.totpSecretEnc), code)) {
      throw new UnauthorizedException('Invalid two-factor code.');
    }
    await this.prisma.user.update({ where: { id: userId }, data: { totpEnabledAt: new Date() } });
    return { recoveryCodes: await this.issueRecoveryCodes(userId) };
  }

  /** Accepts a live TOTP code or burns one recovery code. */
  async verifyCode(userId: string, code: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { totpSecretEnc: true, totpEnabledAt: true } });
    if (!user?.totpSecretEnc || !user.totpEnabledAt) return false;
    if (verifyTotp(this.cipher.decrypt(user.totpSecretEnc), code)) return true;
    const used = await this.prisma.recoveryCode.updateMany({
      where: { userId, codeHash: hashCode(code), usedAt: null },
      data: { usedAt: new Date() },
    });
    return used.count > 0;
  }

  async isEnabled(userId: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { totpEnabledAt: true } });
    return Boolean(user?.totpEnabledAt);
  }

  /** Gate for sensitive actions: password always, plus a code when 2FA is on. */
  async assertSecondFactor(userId: string, password: string, code?: string): Promise<void> {
    await this.users.assertPassword(userId, password);
    if (await this.isEnabled(userId)) {
      if (!code || !(await this.verifyCode(userId, code))) throw new UnauthorizedException('A valid two-factor code is required.');
    }
  }

  async disable(userId: string, password: string, code: string): Promise<void> {
    if (!(await this.isEnabled(userId))) throw new ConflictException('Two-factor authentication is not enabled.');
    await this.assertSecondFactor(userId, password, code);
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { totpSecretEnc: null, totpEnabledAt: null } }),
      this.prisma.recoveryCode.deleteMany({ where: { userId } }),
    ]);
  }

  async regenerateRecoveryCodes(userId: string, password: string, code: string): Promise<{ recoveryCodes: string[] }> {
    if (!(await this.isEnabled(userId))) throw new ConflictException('Two-factor authentication is not enabled.');
    await this.assertSecondFactor(userId, password, code);
    return { recoveryCodes: await this.issueRecoveryCodes(userId) };
  }

  private async issueRecoveryCodes(userId: string): Promise<string[]> {
    const codes = Array.from({ length: RECOVERY_CODE_COUNT }, newRecoveryCode);
    await this.prisma.$transaction([
      this.prisma.recoveryCode.deleteMany({ where: { userId } }),
      this.prisma.recoveryCode.createMany({ data: codes.map((value) => ({ userId, codeHash: hashCode(value) })) }),
    ]);
    return codes;
  }
}
