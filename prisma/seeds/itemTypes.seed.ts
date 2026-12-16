import type { PrismaClient } from "../../src/generated/prisma/client";

type SeedItemTypeInput = {
  key: "medicamento" | "insumoHospitalar" | "equipamento";
  slug: string;
  title: string;
  description: string;
  attributesSchema: object;
};

const itemTypes: SeedItemTypeInput[] = [
  {
    key: "medicamento",
    slug: "medicamento",
    title: "Medicamento",
    description: "Fármacos e medicamentos sujeitos a controle de validade e armazenamento.",
    attributesSchema: {
      activeIngredient: {
        label: "Princípio Ativo",
        type: "string",
        required: true,
      },
      dosage: {
        label: "Dosagem",
        type: "string",
        required: true,
      },
      controlled: {
        label: "Controlado",
        type: "boolean",
        required: true,
      },
      storageTemp: {
        label: "Temperatura de Armazenamento",
        type: "enum",
        required: false,
        options: ["AMBIENTE", "REFRIGERADO", "CONGELADO"],
      },
    },
  },
  {
    key: "insumoHospitalar",
    slug: "insumo-hospitalar",
    title: "Insumo Hospitalar",
    description: "Materiais médicos e descartáveis de uso assistencial.",
    attributesSchema: {
      sterile: {
        label: "Estéril",
        type: "boolean",
        required: true,
      },
      disposable: {
        label: "Descartável",
        type: "boolean",
        required: true,
      },
      size: {
        label: "Tamanho / Capacidade",
        type: "string",
        required: false,
      },
    },
  },
  {
    key: "equipamento",
    slug: "equipamento",
    title: "Equipamento",
    description: "Equipamentos médico-hospitalares e dispositivos de apoio.",
    attributesSchema: {
      patrimonyRequired: {
        label: "Exige Tombamento",
        type: "boolean",
        required: false,
      },
      voltage: {
        label: "Voltagem",
        type: "enum",
        required: false,
        options: ["110V", "220V", "BIVOLT", "N/A"],
      },
    },
  },
];

export async function seedItemTypes(prisma: PrismaClient) {
  console.log("Seeding item types...");

  const itemTypeIds = {} as Record<SeedItemTypeInput["key"], string>;

  for (const itemType of itemTypes) {
    const saved = await prisma.itemType.upsert({
      where: { slug: itemType.slug },
      update: {
        title: itemType.title,
        description: itemType.description,
        attributesSchema: itemType.attributesSchema,
      },
      create: {
        slug: itemType.slug,
        title: itemType.title,
        description: itemType.description,
        attributesSchema: itemType.attributesSchema,
      },
      select: { id: true },
    });

    itemTypeIds[itemType.key] = saved.id;
  }

  console.log(`Item types seeded: ${itemTypes.length}`);
  return itemTypeIds;
}
