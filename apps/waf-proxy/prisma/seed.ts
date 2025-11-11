import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Read rules from JSON file
  const rulesPath = path.join(__dirname, '../../../infra/db/prisma/seed/rules.json');
  const rules = JSON.parse(fs.readFileSync(rulesPath, 'utf-8'));

  console.log(`📋 Found ${rules.length} rules to seed`);

  // Delete existing rules
  await prisma.wafRule.deleteMany({});
  console.log('🗑️  Cleared existing rules');

  // Insert rules
  let count = 0;
  for (const rule of rules) {
    // Generate ID from name
    const id = rule.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    
    await prisma.wafRule.create({
      data: {
        id,
        description: rule.name,
        target: 'request',
        pattern: rule.pattern,
        action: rule.action,
        priority: rule.severity === 'critical' ? 100 : rule.severity === 'high' ? 75 : 50,
        enabled: true, // Always enable rules from seed file
      },
    });
    count++;
  }

  console.log(`✅ Successfully seeded ${count} rules`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Seed failed:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
