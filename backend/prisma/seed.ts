
import { PrismaClient, Role, Difficulty } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // 1. Create Organization
  const org = await prisma.organization.upsert({
    where: { schoolCode: 'KEZA-HIGH' },
    update: {},
    create: {
      name: 'Keza High School',
      schoolCode: 'KEZA-HIGH',
      creditsBalance: 500000
    }
  });

  // 2. Create Users
  const password = await argon2.hash('password123');

  // Headmaster
  const headmaster = await prisma.user.upsert({
    where: { email: 'principal@keza.edu' },
    update: {},
    create: {
      email: 'principal@keza.edu',
      name: 'Principal Khumalo',
      password,
      role: Role.HEADMASTER,
      organizationId: org.id,
      isApproved: true
    }
  });

  // Teacher
  const teacher = await prisma.user.upsert({
    where: { email: 'teacher@keza.edu' },
    update: {},
    create: {
      email: 'teacher@keza.edu',
      name: 'Mr. Dlamini',
      password,
      role: Role.TEACHER,
      organizationId: org.id,
      grade: '10',
      subject: 'Mathematics',
      isApproved: true
    }
  });

  // Student
  const student = await prisma.user.upsert({
    where: { email: 'student@keza.edu' },
    update: {},
    create: {
      email: 'student@keza.edu',
      name: 'Lethabo M.',
      password,
      role: Role.STUDENT,
      organizationId: org.id,
      grade: '10',
      isApproved: true,
      kezaCoins: 100
    }
  });

  console.log(`✅ Users created: Headmaster, Teacher, Student`);

  // 3. Create Curriculum (Math Grade 10)
  const math = await prisma.subject.create({
    data: {
      idempotencyKey: 'math-gr10-caps',
      name: 'Mathematics',
      gradeRange: '10',
      curriculumStandard: 'CAPS',
      phase: 'FET',
      topics: {
        create: [
          {
            title: 'Algebraic Expressions',
            order: 1,
            subTopics: {
              create: [
                {
                  title: 'Factorization',
                  objectives: {
                    create: [
                      { description: 'Factorize trinomials' },
                      { description: 'Difference of two squares' }
                    ]
                  }
                }
              ]
            }
          },
          {
            title: 'Functions',
            order: 2,
            subTopics: {
              create: [
                { title: 'Linear Functions (y = mx + c)' },
                { title: 'Quadratic Functions (Parabola)' }
              ]
            }
          }
        ]
      }
    }
  });

  console.log(`✅ Curriculum created: Mathematics Grade 10`);
}

main()
  .catch((e) => {
    console.error(e);
    (process as any).exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
