// infra/db/seed/run-seed.js
import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main(){
  const prisma = new PrismaClient();
  const rulesDir = path.join(__dirname, 'rules');
  const files = fs.readdirSync(rulesDir).filter(f => f.endsWith('.json'));
  for (const f of files){
    const r = JSON.parse(fs.readFileSync(path.join(rulesDir,f),'utf8'));
    
    // Convert fields array to JSON string if it's an array
    if (Array.isArray(r.fields)) {
      r.fields = JSON.stringify(r.fields);
    }
    
    await prisma.wafRule.upsert({
      where: { id: r.id },
      update: { ...r, updatedAt: new Date() },
      create: { ...r }
    });
    console.log('Upserted', r.id);
  }
  await prisma.$disconnect();
}
main().catch(e => { console.error(e); process.exit(1); });