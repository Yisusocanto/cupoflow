import { PrismaClient } from '@prisma/client';
import { seedAllDemoTenants } from '../src/modules/demo-reset/demo-tenant-seeder';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const forceReset = process.argv.includes('--reset');
  const results = await seedAllDemoTenants(prisma, {
    esSlug: process.env.DEMO_TENANT_SLUG,
    enSlug: process.env.DEMO_TENANT_SLUG_EN,
    forceReset,
  });

  for (const result of results) {
    const action = result.resetPerformed ? 'Seed/reset completed' : 'Existing seed preserved';
    console.log(
      `${action} for tenant "${result.tenantSlug}": ` +
        `${result.appointmentCount} appointments, ${result.acceptedOffersCount} recovered offers, ` +
        `${result.activeWaitlistCount} active waitlist entries, ${result.customerCount} customers`,
    );
  }
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
