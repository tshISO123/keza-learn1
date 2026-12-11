/**
 * Development seed: one demo school, three demo accounts, and a small
 * Grade 10 maths curriculum. Idempotent (safe to run more than once).
 *
 * Refuses to run when NODE_ENV=production. The demo password comes from
 * SEED_DEMO_PASSWORD; nothing is hard-coded.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as argon2 from 'argon2';
import { PrismaClient, Role } from '../src/generated/prisma/client';

if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to seed demo data with NODE_ENV=production.');
  process.exit(1);
}

const connectionString = process.env.DATABASE_URL;
const demoPassword = process.env.SEED_DEMO_PASSWORD;
if (!connectionString) throw new Error('DATABASE_URL is required to seed.');
if (!demoPassword || demoPassword.length < 12) {
  throw new Error('SEED_DEMO_PASSWORD must be set (at least 12 characters) to seed demo accounts.');
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function main() {
  const org = await prisma.organization.upsert({
    where: { schoolCode: 'DEMO-SCHOOL' },
    update: {},
    create: { name: 'Demo School', schoolCode: 'DEMO-SCHOOL', creditsBalance: 500000 },
  });

  const password = await argon2.hash(demoPassword);
  const accounts: { email: string; name: string; role: Role; grade?: string }[] = [
    { email: 'headmaster@demo.test', name: 'Demo Headmaster', role: Role.HEADMASTER },
    { email: 'teacher@demo.test', name: 'Demo Teacher', role: Role.TEACHER },
    { email: 'student@demo.test', name: 'Demo Student', role: Role.STUDENT, grade: '10' },
  ];
  for (const a of accounts) {
    await prisma.user.upsert({
      where: { email: a.email },
      update: {},
      create: { ...a, password, organizationId: org.id, isApproved: true },
    });
  }

  await prisma.subject.upsert({
    where: { idempotencyKey: 'demo-math-gr10' },
    update: {},
    create: {
      idempotencyKey: 'demo-math-gr10',
      organizationId: org.id,
      name: 'Mathematics',
      grade: '10',
      topics: {
        create: [
          {
            name: 'Algebraic Expressions',
            order: 1,
            subTopics: {
              create: [
                {
                  name: 'Factorisation',
                  order: 1,
                  objectives: {
                    create: [{ text: 'Factorise trinomials' }, { text: 'Factorise a difference of two squares' }],
                  },
                },
              ],
            },
          },
          {
            name: 'Functions',
            order: 2,
            subTopics: {
              create: [
                { name: 'Linear functions (y = mx + c)', order: 1 },
                { name: 'Quadratic functions (parabola)', order: 2 },
              ],
            },
          },
        ],
      },
    },
  });

  console.log(`Seeded demo school, ${accounts.length} demo accounts and Grade 10 maths curriculum.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
