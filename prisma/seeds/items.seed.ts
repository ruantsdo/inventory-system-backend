import type { PrismaClient } from "../../src/generated/prisma/client";

interface SeedItemsDeps {
  itemTypeIds: Record<"medicamento" | "insumoHospitalar" | "equipamento", string>;
  manufacturerIds: Record<"medley" | "bd", string>;
  supplierIds: Record<"farmaCentral" | "suprimentosHospitalares", string>;
}

export async function seedItems(prisma: PrismaClient, deps: SeedItemsDeps) {
  console.log("Seeding items...");

  const items = [
    {
      key: "med001" as const,
      identifier: "MED-001",
      gtin: "7896422500123",
      name: "Dipirona Sódica 500mg",
      description: "Analgésico e antipirético em comprimido de 500mg.",
      itemTypeId: deps.itemTypeIds.medicamento,
      manufacturerId: deps.manufacturerIds.medley,
      supplierId: deps.supplierIds.farmaCentral,
      unitOfMeasurement: "comprimido",
      unitSize: 500,
      attributes: {
        activeIngredient: "Dipirona Sódica",
        dosage: "500mg",
        controlled: false,
        storageTemp: "AMBIENTE",
      },
    },
    {
      key: "ins001" as const,
      identifier: "INS-001",
      gtin: "7891234500456",
      name: "Seringa Descartável 5mL",
      description: "Seringa estéril descartável de uso único sem agulha.",
      itemTypeId: deps.itemTypeIds.insumoHospitalar,
      manufacturerId: deps.manufacturerIds.bd,
      supplierId: deps.supplierIds.suprimentosHospitalares,
      unitOfMeasurement: "unidade",
      unitSize: 5,
      attributes: {
        sterile: true,
        disposable: true,
        size: "5mL",
      },
    },
    {
      key: "eqp001" as const,
      identifier: "EQP-001",
      gtin: null,
      name: "Termômetro Clínico Digital",
      description: "Termômetro digital portátil de medição axilar/oral.",
      itemTypeId: deps.itemTypeIds.equipamento,
      manufacturerId: deps.manufacturerIds.bd,
      supplierId: deps.supplierIds.suprimentosHospitalares,
      unitOfMeasurement: "unidade",
      unitSize: 1,
      attributes: {
        patrimonyRequired: false,
        voltage: "N/A",
      },
    },
  ];

  const itemIds = {} as Record<"med001" | "ins001" | "eqp001", string>;

  for (const item of items) {
    const saved = await prisma.item.upsert({
      where: { identifier: item.identifier },
      update: {
        gtin: item.gtin,
        name: item.name,
        description: item.description,
        itemTypeId: item.itemTypeId,
        manufacturerId: item.manufacturerId,
        supplierId: item.supplierId,
        unitOfMeasurement: item.unitOfMeasurement,
        unitSize: item.unitSize,
        attributes: item.attributes,
      },
      create: {
        identifier: item.identifier,
        gtin: item.gtin,
        name: item.name,
        description: item.description,
        itemTypeId: item.itemTypeId,
        manufacturerId: item.manufacturerId,
        supplierId: item.supplierId,
        unitOfMeasurement: item.unitOfMeasurement,
        unitSize: item.unitSize,
        attributes: item.attributes,
        isActive: true,
      },
      select: { id: true },
    });

    itemIds[item.key] = saved.id;
  }

  console.log(`Items seeded: ${items.length}`);
  return itemIds;
}
