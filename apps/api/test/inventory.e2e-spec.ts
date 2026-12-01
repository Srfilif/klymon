/** Unified catalog e2e (real postgres, opt-in with KLYMON_API_E2E=1): free equip, purchase, import. */
import { VersioningType } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';

const enabled = process.env.KLYMON_API_E2E === '1';
const describeIfDb = enabled ? describe : describe.skip;

describeIfDb('unified catalog e2e (real postgres)', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  let prisma: PrismaService;
  const tag = randomUUID().slice(0, 8);
  const email = `inv-${tag}@klymon.example`;
  const password = 'inventory-e2e-password-long';

  async function buildApp() {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const nestApp = moduleRef.createNestApplication({ logger: false });
    nestApp.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    nestApp.useGlobalFilters(new AllExceptionsFilter());
    await nestApp.init();
    return nestApp;
  }

  beforeAll(async () => {
    app = await buildApp();
    prisma = app.get(PrismaService);
    const register = await request(app.getHttpServer()).post('/v1/auth/register').send({ username: `inv_${tag}`.replace(/-/g, '_'), email, password });
    expect(register.status).toBe(201);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await app.close();
  });

  it('equips free items, rejects unaffordable buys, and imports local items idempotently', async () => {
    const server = app.getHttpServer();
    const login = await request(server).post('/v1/auth/login').send({ identifier: email, password });
    const auth = (req: request.Test) => req.set('Authorization', `Bearer ${login.body.accessToken}`);

    const catalog = await request(server).get('/v1/cosmetics');
    expect(catalog.body.length).toBeGreaterThanOrEqual(28);

    const free = await auth(request(server).post('/v1/inventory/equip')).send({ slot: 'cape', cosmeticId: 'cape-klymon-ember' });
    expect(free.status).toBe(201);
    expect(free.body).toEqual({ cape: 'cape-klymon-ember' });

    const broke = await auth(request(server).post('/v1/inventory/purchase')).send({ cosmeticId: 'cape-solar-flare' });
    expect(broke.status).toBe(409);

    const first = await auth(request(server).post('/v1/inventory/import')).send({ cosmeticIds: ['cape-solar-flare', 'ghost-item'] });
    expect(first.body).toEqual({ imported: 1 });
    const again = await auth(request(server).post('/v1/inventory/import')).send({ cosmeticIds: ['cape-solar-flare'] });
    expect(again.body).toEqual({ imported: 0 });

    const inv = await auth(request(server).get('/v1/inventory'));
    expect(inv.body.owned.map((o: { id: string }) => o.id).sort()).toEqual(['cape-klymon-ember', 'cape-solar-flare']);
  });
});
