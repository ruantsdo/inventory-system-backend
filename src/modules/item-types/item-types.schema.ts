import { z } from "zod";

export const itemTypeIdParamSchema = z.object({
  id: z.string().uuid("ID de tipo de item inválido"),
});

export const attributeFieldDefinitionSchema = z
  .object({
    label: z.string().trim().min(1, "Label do atributo é obrigatório"),
    type: z.enum(["string", "number", "boolean", "date", "enum"]),
    required: z.boolean().optional(),
    options: z.array(z.string().trim().min(1)).min(1).optional(),
  })
  .superRefine((field, ctx) => {
    if (field.type === "enum" && (!field.options || field.options.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Campos do tipo enum devem definir ao menos uma opção",
        path: ["options"],
      });
    }
  });

export const attributesSchemaDefinition = z.record(
  z
    .string()
    .regex(
      /^[a-zA-Z_][a-zA-Z0-9_]*$/,
      "Chave de atributo deve começar com letra ou '_' e conter apenas letras, números ou '_'"
    ),
  attributeFieldDefinitionSchema
);

export const createItemTypeSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug deve ter no mínimo 2 caracteres")
    .max(80, "Slug deve ter no máximo 80 caracteres")
    .regex(
      /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/,
      "Slug deve conter apenas letras minúsculas, números, '-' ou '_'"
    ),
  title: z
    .string()
    .trim()
    .min(2, "Título deve ter no mínimo 2 caracteres")
    .max(120, "Título deve ter no máximo 120 caracteres"),
  description: z.string().trim().nullable().optional(),
  attributesSchema: attributesSchemaDefinition.nullable().optional(),
});

export const updateItemTypeSchema = createItemTypeSchema.partial();

export const queryItemTypeSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  includeDeleted: z
    .union([z.boolean(), z.enum(["true", "false"])])
    .transform((val) => (typeof val === "boolean" ? val : val === "true"))
    .optional(),
  sortBy: z.enum(["title", "slug", "createdAt"]).default("title").optional(),
  sortOrder: z.enum(["asc", "desc"]).default("asc").optional(),
});

export const itemsByTypeQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type AttributeFieldDefinition = z.infer<typeof attributeFieldDefinitionSchema>;
export type AttributesSchemaDefinition = z.infer<typeof attributesSchemaDefinition>;
export type CreateItemTypeInput = z.infer<typeof createItemTypeSchema>;
export type UpdateItemTypeInput = z.infer<typeof updateItemTypeSchema>;
export type QueryItemTypeInput = z.infer<typeof queryItemTypeSchema>;
