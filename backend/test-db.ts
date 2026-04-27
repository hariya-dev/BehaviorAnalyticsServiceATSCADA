import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({ log: ['error', 'warn'] });

async function test() {
  try {
    const result = await prisma.$queryRawUnsafe('SELECT 1 AS test');
    console.log('Prisma DB Connection OK:', JSON.stringify(result));

    const users = await prisma.user.findMany();
    console.log('Users found:', users.length, users.map(u => u.username));
  } catch (err: any) {
    console.error('Prisma ERROR:', err.message.substring(0, 300));
  } finally {
    await prisma.$disconnect();
  }
}

test();
