const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

const USERS = [
  { username: 'admin', password: 'admin123', name: 'Administrator', role: 'ADMIN', isFirstLogin: true },
];

async function seedUsers() {
  console.log('👤 Seeding users...');

  let count = 0;
  for (const u of USERS) {
    const passwordHash = await bcrypt.hash(u.password, 12);
    await prisma.user.upsert({
      where: { username: u.username },
      update: { name: u.name, role: u.role, isActive: true, passwordHash, isFirstLogin: u.isFirstLogin },
      create: {
        username: u.username,
        passwordHash,
        name: u.name,
        role: u.role,
        isActive: true,
        isFirstLogin: u.isFirstLogin,
      },
    });
    console.log(`  ✅ ${u.username} (${u.role})`);
    count++;
  }

  console.log(`  🔑 Users seeded: ${count}`);
}

module.exports = { seedUsers };

if (require.main === module) {
  seedUsers()
    .then(() => prisma.$disconnect())
    .catch(async (e) => { console.error('❌ User seed failed:', e); await prisma.$disconnect(); process.exit(1); });
}
