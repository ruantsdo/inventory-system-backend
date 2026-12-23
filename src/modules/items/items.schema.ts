import { z } from "zod";
import { badRequest } from "../../shared/errors/AppError";
import { isValidIsoDateOnly } from "../../shared/utils/date";
import { attributesSchemaDefinition } from "../item-types/item-types.schema";

export const itemIdParamSchema = z.object({
  id: z.string().uuid("ID de item inválido"),
});

export const createItemSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Identificador é obrigatório")
    .max(100, "Identificador deve ter no máximo 100 caracteres"),
  gtin: z
    .string()
    .trim()
    .transform((val) => val.replace(/\D/g, ""))
    .refine(
      (val) => val.length === 0 || [8, 12, 13, 14].includes(val.length),
      "GTIN deve ter 8, 12, 13 ou 14 dígitos numéricos"
    )
    .transform((val) => (val.length > 0 ? val : null))
    .nullable()
    .optional(),
  name: z
    .string()
    .trim()
    .min(2, "Nome deve ter no mínimo 2 caracteres")
    .max(200, "Nome deve ter no máximo 200 caracteres"),
  description: z.string().trim().nullable().optional(),
  itemTypeId: z.string().uuid("ID de tipo de item inválido").nullable().optional(),
  unitOfMeasurement: z
    .string()
    .trim()
    .min(1, "Unidade de medida é obrigatória")
    .max(50, "Unidade de medida deve ter no máximo 50 caracteres"),
  unitSize: z.number().positive("Tamanho da unidade deve ser positivo").nullable().optional(),
  isActive: z.boolean().default(true).optional(),
  attributes: z.record(z.string(), z.unknown()).nullable().optional(),
  manufacturerId: z.string().uuid("ID de fabricante inválido").nullable().optional(),
  supplierId: z.string().uuid("ID de fornecedor inválido").nullable().optional(),
});

export const updateItemSchema = createItemSchema.partial();

export const updateItemAttributesSchema = z.object({
  attributes: z.record(z.string(), z.unknown()).nullable(),
});

export const itemBatchesQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

const booleanFilter = z
  .union([z.boolean(), z.enum(["true", "false"])])
  .transform((val) => (typeof val === "boolean" ? val : val === "true"))
  .optional();

export const queryItemSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  itemTypeId: z.string().uuid().optional(),
  manufacturerId: z.string().uuid().optional(),
  supplierId: z.string().uuid().optional(),
  isActive: booleanFilter,
  includeDeleted: booleanFilter,
  sortBy: z.enum(["name", "identifier", "createdAt", "updatedAt"]).default("name").optional(),
  sortOrder: z.enum(["asc", "desc"]).default("asc").optional(),
});

export const deepSearchItemSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  query: z.string().optional(),
  identifier: z.string().optional(),
  gtin: z.string().optional(),
  name: z.string().optional(),
  itemTypeId: z.string().uuid().optional(),
  manufacturerId: z.string().uuid().optional(),
  supplierId: z.string().uuid().optional(),
  unitOfMeasurement: z.string().optional(),
  isActive: booleanFilter,
  includeDeleted: booleanFilter,
  sortBy: z.enum(["name", "identifier", "createdAt", "updatedAt"]).default("name").optional(),
  sortOrder: z.enum(["asc", "desc"]).default("asc").optional(),
});

export function validateItemAttributes(
  attributes: Record<string, unknown> | null | undefined,
  rawSchema: unknown
): void {
  if (!rawSchema) return;

  const parsedSchema = attributesSchemaDefinition.safeParse(rawSchema);
  if (!parsedSchema.success) return;

  const schema = parsedSchema.data;
  if (Object.keys(schema).length === 0) return;

  const attrs = attributes ?? {};
  const errors: string[] = [];

  for (const key of Object.keys(attrs)) {
    if (!Object.prototype.hasOwnProperty.call(schema, key)) {
      errors.push(`Atributo '${key}' não permitido para este tipo de item`);
    }
  }

  for (const [key, def] of Object.entries(schema)) {
    const value = attrs[key];
    const isEmpty =
      value === undefined ||
      value === null ||
      (typeof value === "string" && value.trim().length === 0);

    if (isEmpty) {
      if (def.required) {
        errors.push(`Atributo '${def.label}' (${key}) é obrigatório`);
      }
      continue;
    }

    switch (def.type) {
      case "string":
        if (typeof value !== "string") {
          errors.push(`Atributo '${def.label}' (${key}) deve ser texto`);
        }
        break;
      case "number":
        if (typeof value !== "number" || !Number.isFinite(value)) {
          errors.push(`Atributo '${def.label}' (${key}) deve ser um número válido`);
        }
        break;
      case "boolean":
        if (typeof value !== "boolean") {
          errors.push(`Atributo '${def.label}' (${key}) deve ser booleano`);
        }
        break;
      case "date":
        if (typeof value !== "string" || !isValidIsoDateOnly(value)) {
          errors.push(`Atributo '${def.label}' (${key}) deve ser uma data válida (YYYY-MM-DD)`);
        }
        break;
      case "enum":
        if (typeof value !== "string" || !def.options?.includes(value)) {
          errors.push(
            `Atributo '${def.label}' (${key}) deve ser um dos valores: ${def.options?.join(", ") ?? ""}`
          );
        }
        break;
    }
  }

  if (errors.length > 0) {
    throw badRequest(`Atributos inválidos: ${errors.join("; ")}`, "Atributos Inválidos");
  }
}

export type CreateItemInput = z.infer<typeof createItemSchema>;
export type UpdateItemInput = z.infer<typeof updateItemSchema>;
export type UpdateItemAttributesInput = z.infer<typeof updateItemAttributesSchema>;
export type QueryItemInput = z.infer<typeof queryItemSchema>;
export type DeepSearchItemInput = z.infer<typeof deepSearchItemSchema>;
