import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { MfaService } from './mfa.service';
import { SecretCipher } from './mfa/secret-cipher';
import { totpAt } from './mfa/totp';

interface Row {
  email: string;
  totpSecretEnc: string | null;
  totpEnabledAt: Date | null;
}

function build() {
  const row: Row = { email: 's@x.com', totpSecretEnc: null, totpEnabledAt: null };
  const codes: Array<{ userId: string; codeHash: string; usedAt: Date | null }> = [];
  const prisma = {
    user: {
      findUnique: jest.fn(async () => ({ ...row })),
      update: jest.fn(async (args: { data: Partial<Row> }) => Object.assign(row, args.data)),
    },
    recoveryCode: {
      count: jest.fn(async () => codes.filter((c) => c.usedAt === null).length),
      deleteMany: jest.fn(async () => {
        codes.length = 0;
        return { count: 0 };
      }),
      createMany: jest.fn(async (args: { data: Array<{ userId: string; codeHash: string }> }) => {
        codes.push(...args.data.map((d) => ({ ...d, usedAt: null })));
        return { count: args.data.length };
      }),
      updateMany: jest.fn(async (args: { where: { codeHash: string } }) => {
        const hit = codes.find((c) => c.codeHash === args.where.codeHash && c.usedAt === null);
        if (hit) hit.usedAt = new Date();
        return { count: hit ? 1 : 0 };
      }),
    },
    $transaction: jest.fn(async (ops: Array<Promise<unknown>>) => Promise.all(ops)),
  };
  const users = { assertPassword: jest.fn(async (_id: string, pw: string) => {
    if (pw !== 'right') throw new UnauthorizedException('Password is incorrect.');
  }) };
  const cipher = new SecretCipher({ get: () => 'k', getOrThrow: () => 'j' } as never);
  const mfa = new MfaService(prisma as never, users as never, cipher);
  return { mfa, row, codes, cipher };
}

describe('MfaService', () => {
  it('walks setup, confirmation and recovery-code login', async () => {
    const { mfa, codes } = build();
    expect(await mfa.status('u1')).toEqual({ enabled: false, setupPending: false, recoveryCodesLeft: 0 });

    const setup = await mfa.beginSetup('u1');
    expect(setup.otpauthUrl).toContain(setup.secret);
    expect((await mfa.status('u1')).setupPending).toBe(true);

    await expect(mfa.enable('u1', '000000')).rejects.toBeInstanceOf(UnauthorizedException);
    const { recoveryCodes } = await mfa.enable('u1', totpAt(setup.secret, Date.now()));
    expect(recoveryCodes).toHaveLength(10);
    expect(codes.every((c) => c.codeHash.length === 64)).toBe(true);
    expect(await mfa.status('u1')).toEqual({ enabled: true, setupPending: false, recoveryCodesLeft: 10 });

    expect(await mfa.verifyCode('u1', totpAt(setup.secret, Date.now()))).toBe(true);
    // A recovery code works once, case and dash insensitive.
    expect(await mfa.verifyCode('u1', recoveryCodes[0]!.toUpperCase())).toBe(true);
    expect(await mfa.verifyCode('u1', recoveryCodes[0]!)).toBe(false);
    expect((await mfa.status('u1')).recoveryCodesLeft).toBe(9);
    await expect(mfa.beginSetup('u1')).rejects.toBeInstanceOf(ConflictException);
  });

  it('needs the password and a live code to disable, and wipes the seed', async () => {
    const { mfa, row, codes } = build();
    const setup = await mfa.beginSetup('u1');
    await mfa.enable('u1', totpAt(setup.secret, Date.now()));
    const code = totpAt(setup.secret, Date.now());
    await expect(mfa.disable('u1', 'wrong', code)).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(mfa.disable('u1', 'right', '000000')).rejects.toBeInstanceOf(UnauthorizedException);
    await mfa.disable('u1', 'right', code);
    expect(row.totpSecretEnc).toBeNull();
    expect(row.totpEnabledAt).toBeNull();
    expect(codes).toHaveLength(0);
    await expect(mfa.disable('u1', 'right', code)).rejects.toBeInstanceOf(ConflictException);
  });

  it('asks for a code on sensitive actions only when 2FA is on', async () => {
    const { mfa } = build();
    await expect(mfa.assertSecondFactor('u1', 'right')).resolves.toBeUndefined();
    const setup = await mfa.beginSetup('u1');
    await mfa.enable('u1', totpAt(setup.secret, Date.now()));
    await expect(mfa.assertSecondFactor('u1', 'right')).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(mfa.assertSecondFactor('u1', 'right', totpAt(setup.secret, Date.now()))).resolves.toBeUndefined();
  });
});
