import { PrismaClient } from '@prisma/client';

export class TestDatabase {
  private prisma: PrismaClient;

  constructor() {
    // Initialize PrismaClient with optional enableTracing from environment variable
    // to avoid "missing field `enableTracing`" error in test environments
    this.prisma = new PrismaClient({
      datasources: {
        db: {
          url: process.env.TEST_DATABASE_URL || 'file:./test.db'
        }
      },
      log: process.env.PRISMA_ENABLE_TRACING === 'true' 
        ? ['query', 'info', 'warn', 'error']
        : ['error']
    });
  }

  async setup(): Promise<void> {
    // Clear existing data
    await this.prisma.wafEvent.deleteMany();
    await this.prisma.wafRule.deleteMany();
    
    // Seed test data
    await this.prisma.wafRule.createMany({
      data: [
        {
          id: 'test-rule-1',
          description: 'Test rule for SQL injection detection',
          target: 'body',
          pattern: "(?i)(union|select|insert|update|delete|drop|create|alter|exec|execute|sp_|xp_)",
          action: 'block',
          priority: 1,
          enabled: true
        },
        {
          id: 'test-rule-2',
          description: 'Test rule for XSS detection',
          target: 'body',
          pattern: "(?i)(<script|javascript:|vbscript:|onload=|onerror=|onclick=)",
          action: 'block',
          priority: 2,
          enabled: true
        }
      ]
    });
  }

  async teardown(): Promise<void> {
    await this.prisma.wafEvent.deleteMany();
    await this.prisma.wafRule.deleteMany();
    await this.prisma.$disconnect();
  }

  async createSecurityEvent(data: any) {
    return this.prisma.wafEvent.create({ data });
  }

  async createRule(data: any) {
    return this.prisma.wafRule.create({ data });
  }

  getPrisma() {
    return this.prisma;
  }
}

export const testDb = new TestDatabase();