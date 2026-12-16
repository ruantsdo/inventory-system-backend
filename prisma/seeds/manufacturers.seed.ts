import type { PrismaClient } from "../../src/generated/prisma/client";

type SeedManufacturerInput = {
  key: "medley" | "bd";
  name: string;
  tradeName: string;
  cnpj: string;
  country: string;
  website: string;
  regulatoryCode: string;
  contact: object;
  address: object;
};

const manufacturers: SeedManufacturerInput[] = [
  {
    key: "medley",
    name: "Medley Indústria Farmacêutica Ltda",
    tradeName: "Medley",
    cnpj: "10588595000792",
    country: "BR",
    website: "https://www.medley.com.br",
    regulatoryCode: "ANVISA-10155",
    contact: {
      email: "sac@medley.com.br",
      phone: "0800-729-8000",
      contactPerson: "Atendimento Institucional",
    },
    address: {
      street: "Rua Macedo Costa",
      number: "55",
      neighborhood: "Jardim Santa Genebra",
      zipCode: "13080-180",
      complement: "Unidade Industrial",
    },
  },
  {
    key: "bd",
    name: "Becton Dickinson Indústrias Cirúrgicas Ltda",
    tradeName: "BD Medical Brasil",
    cnpj: "21551379000874",
    country: "BR",
    website: "https://www.bd.com/pt-br",
    regulatoryCode: "ANVISA-10033",
    contact: {
      email: "atendimento.brasil@bd.com",
      phone: "0800-055-5654",
      contactPerson: "Suporte Hospitalar",
    },
    address: {
      street: "Avenida Presidente Juscelino Kubitschek",
      number: "273",
      neighborhood: "Centro",
      zipCode: "36081-000",
      complement: "Planta Médico-Hospitalar",
    },
  },
];

export async function seedManufacturers(prisma: PrismaClient, cityId: string) {
  console.log("Seeding manufacturers...");

  const manufacturerIds = {} as Record<SeedManufacturerInput["key"], string>;

  for (const manufacturer of manufacturers) {
    const existing = await prisma.manufacturer.findFirst({
      where: { cnpj: manufacturer.cnpj },
      select: { id: true },
    });

    if (existing) {
      manufacturerIds[manufacturer.key] = existing.id;
      continue;
    }

    const created = await prisma.manufacturer.create({
      data: {
        name: manufacturer.name,
        tradeName: manufacturer.tradeName,
        cnpj: manufacturer.cnpj,
        country: manufacturer.country,
        website: manufacturer.website,
        regulatoryCode: manufacturer.regulatoryCode,
        contact: manufacturer.contact,
        address: manufacturer.address,
        cityId,
        isActive: true,
      },
      select: { id: true },
    });

    manufacturerIds[manufacturer.key] = created.id;
  }

  console.log(`Manufacturers seeded: ${manufacturers.length}`);
  return manufacturerIds;
}
