import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function enableAllRules() {
  console.log('🔄 Enabling all rules in database...');
  
  await prisma.wafRule.updateMany({
    data: { enabled: true }
  });
  
  const count = await prisma.wafRule.count({ where: { enabled: true } });
  console.log(`✅ Enabled ${count} rules`);
  
  // Show sample rules
  const rules = await prisma.wafRule.findMany({
    where: { enabled: true },
    take: 5,
    select: { id: true, description: true, enabled: true }
  });
  
  console.log('\nSample enabled rules:');
  rules.forEach(r => console.log(`  - ${r.id}: ${r.description} (enabled: ${r.enabled})`));
}

enableAllRules()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Error:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
