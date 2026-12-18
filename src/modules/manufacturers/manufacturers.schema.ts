import { z } from "zod";

export const manufacturerIdParamSchema = z.object({
  id: z.string().uuid("ID de fabricante inválido"),
});

export const contactSchema = z
  .object({
    email: z.string().email("E-mail inválido").or(z.literal("")).nullable().optional(),
    phone: z.string().nullable().optional(),
    contactPerson: z.string().nullable().optional(),
  })
  .nullable()
  .optional();

export const addressSchema = z
  .object({
    zipCode: z.string().nullable().optional(),
    street: z.string().nullable().optional(),
    number: z.string().nullable().optional(),
    complement: z.string().nullable().optional(),
    neighborhood: z.string().nullable().optional(),
  })
  .nullable()
  .optional();

export const createManufacturerSchema = z.object({
  name: z.string().min(2, "Nome deve ter no mínimo 2 caracteres"),
  tradeName: z.string().nullable().optional(),
  cnpj: z
    .string()
    .transform((val) => val.replace(/\D/g, ""))
    .refine((val) => val.length === 0 || val.length === 14, "CNPJ deve ter 14 dígitos numéricos")
    .transform((val) => (val.length === 14 ? val : null))
    .nullable()
    .optional(),
  stateRegistration: z.string().nullable().optional(),
  country: z.string().min(2).max(3).default("BR").optional(),
  website: z
    .string()
    .transform((val) => {
      const trimmed = val.trim();
      if (!trimmed) return "";
      if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
      return `https://${trimmed}`;
    })
    .pipe(z.string().url("URL inválida").or(z.literal("")))
    .nullable()
    .optional(),
  regulatoryCode: z.string().nullable().optional(),
  contact: contactSchema,
  address: addressSchema,
  cityId: z.string().uuid("ID de cidade inválido").nullable().optional(),
  isActive: z.boolean().default(true).optional(),
});

export const updateManufacturerSchema = createManufacturerSchema.partial();

export const queryManufacturerSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  cityId: z.string().uuid().optional(),
  country: z.string().optional(),
  isActive: z
    .union([z.boolean(), z.enum(["true", "false"])])
    .transform((val) => (typeof val === "boolean" ? val : val === "true"))
    .optional(),
  includeDeleted: z
    .union([z.boolean(), z.enum(["true", "false"])])
    .transform((val) => (typeof val === "boolean" ? val : val === "true"))
    .optional(),
  sortBy: z.enum(["name", "tradeName", "createdAt"]).default("name").optional(),
  sortOrder: z.enum(["asc", "desc"]).default("asc").optional(),
});

export const deepSearchManufacturerSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  query: z.string().optional(),
  name: z.string().optional(),
  cnpj: z.string().optional(),
  cityId: z.string().uuid().optional(),
  country: z.string().optional(),
  isActive: z
    .union([z.boolean(), z.enum(["true", "false"])])
    .transform((val) => (typeof val === "boolean" ? val : val === "true"))
    .optional(),
  includeDeleted: z
    .union([z.boolean(), z.enum(["true", "false"])])
    .transform((val) => (typeof val === "boolean" ? val : val === "true"))
    .optional(),
  sortBy: z.enum(["name", "tradeName", "createdAt"]).default("name").optional(),
  sortOrder: z.enum(["asc", "desc"]).default("asc").optional(),
});

export type ManufacturerIdParam = z.infer<typeof manufacturerIdParamSchema>;
export type CreateManufacturerInput = z.infer<typeof createManufacturerSchema>;
export type UpdateManufacturerInput = z.infer<typeof updateManufacturerSchema>;
export type QueryManufacturerInput = z.infer<typeof queryManufacturerSchema>;
export type DeepSearchManufacturerInput = z.infer<typeof deepSearchManufacturerSchema>;
