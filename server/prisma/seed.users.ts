import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const prisma = new PrismaClient();

const USERS = [
  {
    username: "admin",
    password: "admin123",
    name: "Administrator",
    role: "ADMIN",
    isFirstLogin: true,
  },
];

async function seedUsers() {
  console.log("👤 Seeding users...");

  let count = 0;
  for (const u of USERS) {
    const passwordHash = await bcrypt.hash(u.password, 12);
    await prisma.user.upsert({
      where: { username: u.username },
      update: {
        name: u.name,
        role: u.role,
        isActive: true,
        passwordHash,
        isFirstLogin: u.isFirstLogin,
      },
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

export { seedUsers };
