import { z } from "zod";
import { badRequest, forbidden } from "../../shared/errors/AppError";

export const locationIdParamSchema = z.object({
  id: z.string().uuid("ID de localização inválido"),
});

export const createLocationSchema = z.object({
  facilityId: z.string().uuid("ID de unidade inválido").optional(),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, "Código deve ter no mínimo 2 caracteres")
    .max(50, "Código deve ter no máximo 50 caracteres")
    .regex(/^[A-Z0-9][A-Z0-9._-]*$/, "Código deve conter apenas letras, números, '.', '-' ou '_'"),
  name: z
    .string()
    .trim()
    .min(2, "Nome deve ter no mínimo 2 caracteres")
    .max(120, "Nome deve ter no máximo 120 caracteres")
    .nullable()
    .optional(),
  description: z
    .string()
    .trim()
    .max(500, "Descrição deve ter no máximo 500 caracteres")
    .nullable()
    .optional(),
  isActive: z.boolean().default(true).optional(),
});

export const updateLocationSchema = createLocationSchema.omit({ facilityId: true }).partial();

const booleanFilter = z
  .union([z.boolean(), z.enum(["true", "false"])])
  .transform((val) => (typeof val === "boolean" ? val : val === "true"))
  .optional();

export const queryLocationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  facilityId: z.string().uuid().optional(),
  isActive: booleanFilter,
  includeDeleted: booleanFilter,
  sortBy: z.enum(["code", "name", "createdAt", "updatedAt"]).default("code").optional(),
  sortOrder: z.enum(["asc", "desc"]).default("asc").optional(),
});

export const deepSearchLocationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  query: z.string().optional(),
  code: z.string().optional(),
  name: z.string().optional(),
  facilityId: z.string().uuid().optional(),
  isActive: booleanFilter,
  includeDeleted: booleanFilter,
  sortBy: z.enum(["code", "name", "createdAt", "updatedAt"]).default("code").optional(),
  sortOrder: z.enum(["asc", "desc"]).default("asc").optional(),
});

export function resolveFacilityFilter(
  activeFacilityId: string,
  requestedFacilityId?: string
): string | undefined {
  if (activeFacilityId === "ALL") {
    return requestedFacilityId;
  }

  if (requestedFacilityId && requestedFacilityId !== activeFacilityId) {
    throw forbidden("Você não tem acesso às localizações da unidade informada.", "Acesso negado");
  }

  return activeFacilityId;
}

export function resolveCreateFacilityId(
  activeFacilityId: string,
  requestedFacilityId?: string
): string {
  if (activeFacilityId === "ALL") {
    if (!requestedFacilityId) {
      throw badRequest(
        "Informe a unidade (facilityId) ao criar uma localização no modo global.",
        "Unidade obrigatória"
      );
    }
    return requestedFacilityId;
  }

  if (requestedFacilityId && requestedFacilityId !== activeFacilityId) {
    throw forbidden(
      "Você não pode criar localizações em uma unidade diferente da unidade ativa.",
      "Acesso negado"
    );
  }

  return activeFacilityId;
}

export function assertLocationFacilityScope(
  activeFacilityId: string,
  locationFacilityId: string
): void {
  if (activeFacilityId !== "ALL" && locationFacilityId !== activeFacilityId) {
    throw forbidden("Você não tem acesso à localização de outra unidade.", "Acesso negado");
  }
}

export type CreateLocationInput = z.infer<typeof createLocationSchema>;
export type UpdateLocationInput = z.infer<typeof updateLocationSchema>;
export type QueryLocationInput = z.infer<typeof queryLocationSchema>;
export type DeepSearchLocationInput = z.infer<typeof deepSearchLocationSchema>;
