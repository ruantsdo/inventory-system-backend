import type { PrismaClient } from "../../src/generated/prisma/client";

type SeedLocationInput = {
  facilityName: string;
  code: string;
  name: string;
  description: string;
};

const defaultLocations: SeedLocationInput[] = [
  {
    facilityName: "Armazém Principal",
    code: "ALM-GERAL",
    name: "Almoxarifado Geral",
    description: "Área principal de armazenagem e separação de insumos e medicamentos.",
  },
  {
    facilityName: "Armazém Principal",
    code: "ALM-REFRIG",
    name: "Câmara Fria",
    description: "Localização refrigerada para itens termolábeis.",
  },
  {
    facilityName: "Armazém Principal",
    code: "ALM-QUARENT",
    name: "Área de Quarentena",
    description: "Área isolada para conferência de recebimento e lotes bloqueados.",
  },
  {
    facilityName: "Unidade de Saúde Central",
    code: "FARM-DISP",
    name: "Farmácia de Dispensação",
    description: "Estoque de dispensação ambulatorial e assistencial.",
  },
  {
    facilityName: "Unidade de Saúde Central",
    code: "ENF-POSTO",
    name: "Posto de Enfermagem",
    description: "Estoque satélite para consumo imediato em procedimentos.",
  },
];

export async function seedLocations(
  prisma: PrismaClient,
  facilities: { id: string; name: string }[]
) {
  console.log("Seeding locations...");

  const facilityMap = new Map(facilities.map((f) => [f.name, f.id]));
  let seededCount = 0;

  for (const location of defaultLocations) {
    const facilityId = facilityMap.get(location.facilityName);
    if (!facilityId) continue;

    await prisma.location.upsert({
      where: {
        facilityId_code: {
          facilityId,
          code: location.code,
        },
      },
      update: {
        name: location.name,
        description: location.description,
      },
      create: {
        facilityId,
        code: location.code,
        name: location.name,
        description: location.description,
        isActive: true,
      },
    });

    seededCount += 1;
  }

  console.log(`Locations seeded: ${seededCount}`);
}
