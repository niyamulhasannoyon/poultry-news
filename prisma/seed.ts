import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { seedPublicContent } from "./seed-content";

const prisma = new PrismaClient();

async function main() {
  const isProd = process.env.NODE_ENV === "production";
  if (isProd && !process.env.ADMIN_PASSWORD) {
    throw new Error(
      "ADMIN_PASSWORD environment variable must be explicitly set when seeding in production."
    );
  }
  if (isProd && !process.env.ADMIN_EMAIL) {
    throw new Error(
      "ADMIN_EMAIL environment variable must be explicitly set when seeding in production."
    );
  }

  const adminEmail = (process.env.ADMIN_EMAIL || "admin@akhipoultry.com").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "AkhiPoultry@2026";
  const adminName = process.env.ADMIN_NAME || "আখি পোল্ট্রি এডিটর";

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: adminName,
      passwordHash,
      role: "ADMIN",
    },
  });

  await seedPublicContent(prisma);

  console.log(
    "Seeded Akhi Poultry Farm database cleanly (4 articles, today's market rates, admin user, studio settings)."
  );
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
