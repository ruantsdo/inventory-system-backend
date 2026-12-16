import { z } from "zod";

export const supplierIdParamSchema = z.object({
  id: z.string().uuid("ID de fornecedor inválido"),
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

export const createSupplierSchema = z.object({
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
  defaultLeadTimeDays: z
    .number()
    .int("Lead time deve ser um número inteiro")
    .nonnegative("Lead time deve ser maior ou igual a 0")
    .nullable()
    .optional(),
  minOrderValue: z
    .number()
    .nonnegative("Valor mínimo deve ser maior ou igual a 0")
    .nullable()
    .optional(),
  paymentTerms: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
});

export const updateSupplierSchema = createSupplierSchema.partial();

export const querySupplierSchema = z.object({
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
  sortBy: z
    .enum(["name", "tradeName", "createdAt", "defaultLeadTimeDays", "minOrderValue"])
    .default("name")
    .optional(),
  sortOrder: z.enum(["asc", "desc"]).default("asc").optional(),
});

export const deepSearchSupplierSchema = z.object({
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
  sortBy: z
    .enum(["name", "tradeName", "createdAt", "defaultLeadTimeDays", "minOrderValue"])
    .default("name")
    .optional(),
  sortOrder: z.enum(["asc", "desc"]).default("asc").optional(),
});

export type SupplierIdParam = z.infer<typeof supplierIdParamSchema>;
export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
export type UpdateSupplierInput = z.infer<typeof updateSupplierSchema>;
export type QuerySupplierInput = z.infer<typeof querySupplierSchema>;
export type DeepSearchSupplierInput = z.infer<typeof deepSearchSupplierSchema>;
