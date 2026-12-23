import type { PrismaClient } from "../../src/generated/prisma/client";
import { BatchStatus } from "../../src/generated/prisma/enums";

interface SeedBatchesDeps {
  itemIds: Record<"med001" | "ins001" | "eqp001", string>;
  manufacturerIds: Record<"medley" | "bd", string>;
  supplierIds: Record<"farmaCentral" | "suprimentosHospitalares", string>;
}

export async function seedBatches(prisma: PrismaClient, deps: SeedBatchesDeps) {
  console.log("Seeding batches...");

  const batches = [
    {
      itemId: deps.itemIds.med001,
      manufacturerId: deps.manufacturerIds.medley,
      supplierId: deps.supplierIds.farmaCentral,
      batchCode: "DIP-2026-001",
      expirationDate: new Date("2028-06-30T00:00:00.000Z"),
      quantityReceived: 1000,
      quantityAvailable: 1000,
      unitCost: 0.35,
      status: BatchStatus.RELEASED,
    },
    {
      itemId: deps.itemIds.ins001,
      manufacturerId: deps.manufacturerIds.bd,
      supplierId: deps.supplierIds.suprimentosHospitalares,
      batchCode: "SER-2026-001",
      expirationDate: new Date("2029-12-31T00:00:00.000Z"),
      quantityReceived: 500,
      quantityAvailable: 500,
      unitCost: 0.8,
      status: BatchStatus.QUARANTINED,
    },
    {
      itemId: deps.itemIds.eqp001,
      manufacturerId: deps.manufacturerIds.bd,
      supplierId: deps.supplierIds.suprimentosHospitalares,
      batchCode: "TRM-2026-001",
      expirationDate: null,
      quantityReceived: 50,
      quantityAvailable: 50,
      unitCost: 18.5,
      status: BatchStatus.OPEN,
    },
  ];

  for (const batch of batches) {
    const existing = await prisma.batch.findFirst({
      where: {
        itemId: batch.itemId,
        batchCode: batch.batchCode,
      },
      select: { id: true },
    });

    if (existing) {
      continue;
    }

    await prisma.batch.create({
      data: {
        itemId: batch.itemId,
        manufacturerId: batch.manufacturerId,
        supplierId: batch.supplierId,
        batchCode: batch.batchCode,
        expirationDate: batch.expirationDate,
        quantityReceived: batch.quantityReceived,
        quantityAvailable: batch.quantityAvailable,
        unitCost: batch.unitCost,
        status: batch.status,
      },
    });
  }

  console.log(`Batches seeded: ${batches.length}`);
}
