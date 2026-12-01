import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'node:crypto';
import { MailerService } from '../mailer/mailer.service';
import { PrismaService } from '../prisma/prisma.service';
import { EMAIL_VERIFICATION_TTL_MS } from './auth.service';
import { MfaService, type TwoFactorStatus } from './mfa.service';

export interface SecurityOverview {
  email: string;
  emailVerified: boolean;
  /** Address waiting for confirmation after an email change request. */
  pendingEmail: string | null;
  twoFactor: TwoFactorStatus;
}

/**
 * Account-level security operations that are not part of authentication
 * itself: the security overview, email change, deactivation and deletion.
 */
@Injectable()
export class AccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mfa: MfaService,
    private readonly mailer: MailerService,
    private readonly config: ConfigService,
  ) {}

  async overview(userId: string): Promise<SecurityOverview> {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { email: true, emailVerifiedAt: true } });
    if (!user) throw new NotFoundException('Account not found.');
    const [pending, twoFactor] = await Promise.all([
      this.prisma.emailVerificationToken.findFirst({
        where: { userId, consumedAt: null, expiresAt: { gt: new Date() }, newEmail: { not: null } },
        orderBy: { createdAt: 'desc' },
        select: { newEmail: true },
      }),
      this.mfa.status(userId),
    ]);
    return { email: user.email, emailVerified: user.emailVerifiedAt !== null, pendingEmail: pending?.newEmail ?? null, twoFactor };
  }

  /** Sends a confirmation link to the NEW address; the swap happens when it is opened. */
  async requestEmailChange(userId: string, newEmail: string, password: string, code?: string): Promise<{ devToken?: string }> {
    await this.mfa.assertSecondFactor(userId, password, code);
    const email = newEmail.trim().toLowerCase();
    const taken = await this.prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (taken) {
      throw new ConflictException(taken.id === userId ? 'That is already your email.' : 'Email is already taken.');
    }
    const token = randomBytes(32).toString('hex');
    await this.prisma.emailVerificationToken.deleteMany({ where: { userId, consumedAt: null } });
    await this.prisma.emailVerificationToken.create({
      data: {
        userId,
        newEmail: email,
        tokenHash: createHash('sha256').update(token, 'utf8').digest('hex'),
        expiresAt: new Date(Date.now() + EMAIL_VERIFICATION_TTL_MS),
      },
    });
    const webUrl = this.config.getOrThrow<string>('PUBLIC_WEB_URL');
    await this.mailer.send({
      to: email,
      subject: 'Confirm your new Klymon email',
      text: `Confirm your new Klymon email (valid 24 hours): ${webUrl}/verify-email?token=${token}\nIf you did not ask for this, ignore this email.`,
    });
    return this.config.get('DEV_EXPOSE_TOKENS') === 'true' ? { devToken: token } : {};
  }

  async cancelEmailChange(userId: string): Promise<void> {
    await this.prisma.emailVerificationToken.deleteMany({ where: { userId, consumedAt: null, newEmail: { not: null } } });
  }

  /** Hides the profile and signs every device out. The next successful login reactivates the account. */
  async disable(userId: string, password: string, code?: string): Promise<void> {
    await this.mfa.assertSecondFactor(userId, password, code);
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: userId }, data: { disabledAt: now } }),
      this.prisma.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: now } }),
    ]);
  }

  /** Permanent removal. Every owned row cascades; the typed username guards against misclicks. */
  async remove(userId: string, input: { password: string; code?: string; confirmUsername: string }): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { username: true } });
    if (!user) throw new NotFoundException('Account not found.');
    if (user.username !== input.confirmUsername) {
      throw new BadRequestException('Type your exact username to confirm.');
    }
    await this.mfa.assertSecondFactor(userId, input.password, input.code);
    await this.prisma.user.delete({ where: { id: userId } });
  }
}
