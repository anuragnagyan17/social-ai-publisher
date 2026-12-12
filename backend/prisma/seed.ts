import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const email = 'demo@socialai.test';
  const passwordHash = await bcrypt.hash('Demo@1234', 10);

  await prisma.user.upsert({
    where: { email },
    update: { passwordHash, name: 'Demo User' },
    create: {
      email,
      passwordHash,
      name: 'Demo User',
    },
  });

  console.log(`Seeded demo user: ${email}`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
