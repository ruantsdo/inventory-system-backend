import type { PrismaClient } from "../../src/generated/prisma/client";

type SeedSupplierInput = {
  key: "farmaCentral" | "suprimentosHospitalares";
  name: string;
  tradeName: string;
  cnpj: string;
  country: string;
  website: string;
  regulatoryCode: string;
  defaultLeadTimeDays: number;
  minOrderValue: number;
  paymentTerms: string;
  notes: string;
  contact: object;
  address: object;
};

const suppliers: SeedSupplierInput[] = [
  {
    key: "farmaCentral",
    name: "Distribuidora Farma Central Ltda",
    tradeName: "Farma Central",
    cnpj: "12345678000195",
    country: "BR",
    website: "https://www.farmacentral.example.com.br",
    regulatoryCode: "AFE-700123",
    defaultLeadTimeDays: 5,
    minOrderValue: 500,
    paymentTerms: "30 dias",
    notes: "Fornecedor padrão para medicamentos essenciais.",
    contact: {
      email: "pedidos@farmacentral.example.com.br",
      phone: "(75) 3400-1000",
      contactPerson: "Comercial Hospitalar",
    },
    address: {
      street: "Rua dos Fornecedores",
      number: "450",
      neighborhood: "Centro",
      zipCode: "48000-100",
      complement: "Galpão 2",
    },
  },
  {
    key: "suprimentosHospitalares",
    name: "Suprimentos Hospitalares Ltda",
    tradeName: "SupriHosp",
    cnpj: "98765432000180",
    country: "BR",
    website: "https://www.suprihosp.example.com.br",
    regulatoryCode: "AFE-700456",
    defaultLeadTimeDays: 7,
    minOrderValue: 300,
    paymentTerms: "28/56 dias",
    notes: "Fornecedor padrão para insumos descartáveis e equipamentos.",
    contact: {
      email: "vendas@suprihosp.example.com.br",
      phone: "(75) 3400-2000",
      contactPerson: "Setor de Licitações",
    },
    address: {
      street: "Avenida Logística",
      number: "820",
      neighborhood: "Distrito Industrial",
      zipCode: "48000-200",
      complement: "Bloco B",
    },
  },
];

export async function seedSuppliers(prisma: PrismaClient, cityId: string) {
  console.log("Seeding suppliers...");

  const supplierIds = {} as Record<SeedSupplierInput["key"], string>;

  for (const supplier of suppliers) {
    const existing = await prisma.supplier.findFirst({
      where: { cnpj: supplier.cnpj },
      select: { id: true },
    });

    if (existing) {
      supplierIds[supplier.key] = existing.id;
      continue;
    }

    const created = await prisma.supplier.create({
      data: {
        name: supplier.name,
        tradeName: supplier.tradeName,
        cnpj: supplier.cnpj,
        country: supplier.country,
        website: supplier.website,
        regulatoryCode: supplier.regulatoryCode,
        defaultLeadTimeDays: supplier.defaultLeadTimeDays,
        minOrderValue: supplier.minOrderValue,
        paymentTerms: supplier.paymentTerms,
        notes: supplier.notes,
        contact: supplier.contact,
        address: supplier.address,
        cityId,
        isActive: true,
      },
      select: { id: true },
    });

    supplierIds[supplier.key] = created.id;
  }

  console.log(`Suppliers seeded: ${suppliers.length}`);
  return supplierIds;
}
