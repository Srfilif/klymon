import { applyWelcomeGrants } from './welcome-grants';

function setup(rules: Array<{ points: number; cosmeticIds: string[] }>) {
  const tx = {
    wallet: { upsert: jest.fn(async () => ({ id: 'w1', balance: 500 })) },
    walletTransaction: { create: jest.fn(async () => ({})) },
    cosmetic: { findMany: jest.fn(async () => [{ id: 'cape-basic' }]) },
    userCosmetic: { createMany: jest.fn(async () => ({ count: 1 })) },
  };
  const prisma = {
    welcomeGrant: { findMany: jest.fn(async () => rules) },
    $transaction: jest.fn(async (fn: (t: typeof tx) => Promise<void>) => fn(tx)),
  };
  return { tx, prisma };
}

describe('applyWelcomeGrants', () => {
  it('sums points and unions cosmetics across active rules', async () => {
    const { tx, prisma } = setup([
      { points: 300, cosmeticIds: ['cape-basic'] },
      { points: 200, cosmeticIds: ['cape-basic'] },
    ]);
    await applyWelcomeGrants(prisma as never, 'u1');
    expect(tx.wallet.upsert).toHaveBeenCalledWith(expect.objectContaining({ update: { balance: { increment: 500 } } }));
    expect(tx.userCosmetic.createMany).toHaveBeenCalledWith({ data: [{ userId: 'u1', cosmeticId: 'cape-basic', source: 'gift' }], skipDuplicates: true });
  });

  it('does nothing without active rules', async () => {
    const { prisma } = setup([]);
    await applyWelcomeGrants(prisma as never, 'u1');
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
