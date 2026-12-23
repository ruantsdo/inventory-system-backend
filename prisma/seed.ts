import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { seedAdmin } from "./seeds/admin.seed";
import { seedBatches } from "./seeds/batches.seed";
import { seedCity } from "./seeds/city.seed";
import { seedFacilities } from "./seeds/facilities.seed";
import { seedItemTypes } from "./seeds/itemTypes.seed";
import { seedItems } from "./seeds/items.seed";
import { seedLocations } from "./seeds/locations.seed";
import { seedManufacturers } from "./seeds/manufacturers.seed";
import { seedPermissions } from "./seeds/permissions";
import { seedRoles } from "./seeds/roles.seed";
import { seedSuppliers } from "./seeds/suppliers.seed";
import { seedTestUser1 } from "./seeds/testUser1.seed";
import { seedTestUser2 } from "./seeds/testUser2.seed";
import { seedTestUser3 } from "./seeds/testUser3.seed";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is not set");
}

const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Starting seed...");

  await seedPermissions(prisma);
  await seedRoles(prisma);

  const city = await seedCity(prisma);
  const facilities = await seedFacilities(prisma, city.id);
  await seedLocations(prisma, facilities);

  const adminRole = await prisma.role.findUnique({
    where: { name: "ADMIN_ROOT" },
  });

  if (!adminRole) {
    throw new Error("ADMIN role not found after seeding roles");
  }

  await seedAdmin(prisma, adminRole.id);
  await seedTestUser1(prisma, facilities, city);
  await seedTestUser2(prisma, facilities, city);
  await seedTestUser3(prisma, facilities, city);

  const manufacturerIds = await seedManufacturers(prisma, city.id);
  const supplierIds = await seedSuppliers(prisma, city.id);
  const itemTypeIds = await seedItemTypes(prisma);
  const itemIds = await seedItems(prisma, { itemTypeIds, manufacturerIds, supplierIds });
  await seedBatches(prisma, { itemIds, manufacturerIds, supplierIds });

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
