import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testRuleEngine() {
  console.log('Testing rule-engine Prisma client...');
  
  const rules = await prisma.wafRule.findMany({
    where: { enabled: true }
  });
  
  console.log(`✓ Found ${rules.length} enabled rules in database`);
  console.log('\nFirst 3 rules:');
  rules.slice(0, 3).forEach(r => {
    console.log(`  - ${r.id}: ${r.description}`);
  });
  
  await prisma.$disconnect();
}

testRuleEngine();
