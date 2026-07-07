import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function upsertUser(email: string, name: string, password: string, role: "admin" | "tech") {
  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, name, passwordHash, role },
  });
  console.log(`Seeded user: ${email} (${role})`);
}

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@foodhub.local";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe123!";
  const techEmail = process.env.SEED_TECH_EMAIL ?? "tech@foodhub.local";
  const techPassword = process.env.SEED_TECH_PASSWORD ?? "ChangeMe123!";

  await upsertUser(adminEmail, "Admin", adminPassword, "admin");
  await upsertUser(techEmail, "Tech", techPassword, "tech");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
