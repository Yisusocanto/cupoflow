import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { PrismaService } from '../src/infrastructure/database/prisma.service';
import { REFRESH_COOKIE_NAME } from '../src/modules/auth/auth.controller';

function extractRefreshCookieHeader(setCookieHeaders: string[] | string | undefined): string {
  const headers = Array.isArray(setCookieHeaders)
    ? setCookieHeaders
    : setCookieHeaders
      ? [setCookieHeaders]
      : [];

  const target = headers.find((header) => header.startsWith(`${REFRESH_COOKIE_NAME}=`));
  if (!target) {
    throw new Error('Expected refresh cookie header to be present');
  }
  const [cookiePair] = target.split(';');
  if (!cookiePair) {
    throw new Error('Malformed Set-Cookie header');
  }
  return cookiePair;
}

describe('AuthModule (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const createdTenantIds: string[] = [];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    if (createdTenantIds.length > 0) {
      await prisma.tenant.deleteMany({
        where: { id: { in: createdTenantIds } },
      });
    }
    await app.close();
  });

  it('registers tenant, authenticates, rotates refresh tokens and logs out', async () => {
    const suffix = randomUUID().slice(0, 8);
    const slug = `aura-test-${suffix}`;
    const email = `owner-${suffix}@cupoflow.test`;
    const password = 'StrongPassword123!';

    const registerRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register-tenant')
      .send({
        tenantName: `Clinica Test ${suffix}`,
        tenantSlug: slug,
        timezone: 'America/Bogota',
        industry: 'clinic',
        ownerFullName: 'Dra. Laura Gomez',
        email,
        password,
      })
      .expect(201);

    expect(registerRes.body.accessToken).toEqual(expect.any(String));
    expect(registerRes.body.user.role).toBe('OWNER');
    expect(registerRes.body.tenant.slug).toBe(slug);
    createdTenantIds.push(registerRes.body.tenant.id);

    const setCookieHeader = registerRes.headers['set-cookie'];
    const rawSetCookie = Array.isArray(setCookieHeader) ? setCookieHeader.join(';') : String(setCookieHeader);
    expect(rawSetCookie).toContain('HttpOnly');

    await request(app.getHttpServer())
      .post('/api/v1/auth/register-tenant')
      .send({
        tenantName: 'Duplicate Slug Clinic',
        tenantSlug: slug,
        ownerFullName: 'Another Owner',
        email: `other-${suffix}@cupoflow.test`,
        password,
      })
      .expect(409);

    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);

    const meRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${registerRes.body.accessToken}`)
      .expect(200);

    expect(meRes.body.user.email).toBe(email);
    expect(meRes.body.tenant.id).toBe(registerRes.body.tenant.id);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password: 'WrongPassword!' })
      .expect(401);

    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password })
      .expect(200);

    const initialCookie = extractRefreshCookieHeader(loginRes.headers['set-cookie']);

    const refreshRes = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', [initialCookie])
      .expect(200);

    expect(refreshRes.body.accessToken).toEqual(expect.any(String));
    const rotatedCookie = extractRefreshCookieHeader(refreshRes.headers['set-cookie']);
    expect(rotatedCookie).not.toBe(initialCookie);

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', [initialCookie])
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Cookie', [rotatedCookie])
      .expect(204);

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', [rotatedCookie])
      .expect(401);
  });
});
