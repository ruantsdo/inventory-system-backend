import { z } from "zod";

export const contactSchema = z
  .object({
    email: z.string().email("E-mail inválido").optional(),
    phone: z.string().optional(),
    contactPerson: z.string().optional(),
  })
  .optional();

export const createManufacturerSchema = z.object({
  name: z.string().min(2, "Nome deve ter no mínimo 2 caracteres"),
  cnpj: z
    .string()
    .transform((val) => val.replace(/\D/g, ""))
    .refine((val) => val.length === 0 || val.length === 14, "CNPJ deve ter 14 dígitos numéricos")
    .optional(),
  contact: contactSchema,
  cityId: z.string().uuid("ID de cidade inválido").optional(),
});

export const updateManufacturerSchema = createManufacturerSchema.partial();

export const queryManufacturerSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  cityId: z.string().uuid().optional(),
});

export type CreateManufacturerInput = z.infer<typeof createManufacturerSchema>;
export type UpdateManufacturerInput = z.infer<typeof updateManufacturerSchema>;
export type QueryManufacturerInput = z.infer<typeof queryManufacturerSchema>;
