import { z } from "zod";

export const contactSchema = z
  .object({
    email: z.string().email("E-mail inválido").optional(),
    phone: z.string().optional(),
    contactPerson: z.string().optional(),
  })
  .optional();

export const addressSchema = z
  .object({
    zipCode: z.string().optional(),
    street: z.string().optional(),
    number: z.string().optional(),
    complement: z.string().optional(),
    neighborhood: z.string().optional(),
  })
  .optional();

export const createManufacturerSchema = z.object({
  name: z.string().min(2, "Nome deve ter no mínimo 2 caracteres"),
  tradeName: z.string().optional(),
  cnpj: z
    .string()
    .transform((val) => val.replace(/\D/g, ""))
    .refine((val) => val.length === 0 || val.length === 14, "CNPJ deve ter 14 dígitos numéricos")
    .optional(),
  country: z.string().min(2).max(3).default("BR").optional(),
  website: z
    .string()
    .transform((val) => {
      const trimmed = val.trim();
      if (!trimmed) return trimmed;
      if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
      return `https://${trimmed}`;
    })
    .pipe(z.string().url("URL inválida").or(z.literal("")))
    .optional(),
  regulatoryCode: z.string().optional(),
  contact: contactSchema,
  address: addressSchema,
  cityId: z.string().uuid("ID de cidade inválido").optional(),
  isActive: z.boolean().default(true).optional(),
});

export const updateManufacturerSchema = createManufacturerSchema.partial();

export const queryManufacturerSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(1000).default(1000),
  search: z.string().optional(),
  cityId: z.string().uuid().optional(),
  country: z.string().optional(),
  isActive: z
    .union([z.boolean(), z.enum(["true", "false"])])
    .transform((val) => (typeof val === "boolean" ? val : val === "true"))
    .optional(),
});

export type CreateManufacturerInput = z.infer<typeof createManufacturerSchema>;
export type UpdateManufacturerInput = z.infer<typeof updateManufacturerSchema>;
export type QueryManufacturerInput = z.infer<typeof queryManufacturerSchema>;
