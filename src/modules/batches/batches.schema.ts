import { z } from "zod";
import { BatchStatus } from "../../generated/prisma/enums";
import { badRequest } from "../../shared/errors/AppError";
import type { IsoDateOnly } from "../../shared/types/api.contracts";
import { isDateOnlyExpired, isoDateOnlyToDateSchema } from "../../shared/utils/date";

export const batchIdParamSchema = z.object({
  id: z.string().uuid("ID de lote inválido"),
});

export const createBatchSchema = z
  .object({
    itemId: z.string().uuid("ID de item inválido"),
    supplierId: z.string().uuid("ID de fornecedor inválido").nullable().optional(),
    manufacturerId: z.string().uuid("ID de fabricante inválido").nullable().optional(),
    batchCode: z
      .string()
      .trim()
      .min(1, "Código do lote não pode ser vazio")
      .max(80, "Código do lote deve ter no máximo 80 caracteres")
      .nullable()
      .optional(),
    expirationDate: isoDateOnlyToDateSchema("Data de validade inválida (use YYYY-MM-DD)")
      .nullable()
      .optional(),
    quantityReceived: z.number().min(1, "Quantidade recebida deve ser no mínimo 1"),
    quantityAvailable: z
      .number()
      .nonnegative("Quantidade disponível deve ser maior ou igual a 0")
      .optional(),
    unitCost: z
      .number()
      .nonnegative("Custo unitário deve ser maior ou igual a 0")
      .nullable()
      .optional(),
    status: z.enum(["OPEN", "QUARANTINED"]).default("OPEN").optional(),
  })
  .superRefine((data, ctx) => {
    if (data.quantityAvailable !== undefined && data.quantityAvailable > data.quantityReceived) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Quantidade disponível não pode ser maior que a quantidade recebida",
        path: ["quantityAvailable"],
      });
    }
  });

export const updateBatchSchema = z.object({
  supplierId: z.string().uuid("ID de fornecedor inválido").nullable().optional(),
  manufacturerId: z.string().uuid("ID de fabricante inválido").nullable().optional(),
  batchCode: z
    .string()
    .trim()
    .min(1, "Código do lote não pode ser vazio")
    .max(80, "Código do lote deve ter no máximo 80 caracteres")
    .nullable()
    .optional(),
  expirationDate: isoDateOnlyToDateSchema("Data de validade inválida (use YYYY-MM-DD)")
    .nullable()
    .optional(),
  unitCost: z
    .number()
    .nonnegative("Custo unitário deve ser maior ou igual a 0")
    .nullable()
    .optional(),
});

export const quarantineBatchSchema = z.object({
  reason: z.string().trim().min(1, "O motivo do bloqueio é obrigatório.").max(500),
  temperatureRecorded: z.number().optional(),
  batchInspectionReportId: z.string().uuid("ID do relatório de inspeção inválido").optional(),
});

export const releaseBatchSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});

export const expireBatchSchema = z.object({
  reason: z.string().trim().max(500).optional(),
  expirationDate: isoDateOnlyToDateSchema("Data de validade inválida (use YYYY-MM-DD)").optional(),
});

export const receiveBatchSchema = z.object({
  quantity: z.number().min(1, "Quantidade recebida deve ser no mínimo 1"),
  unitCost: z
    .number()
    .nonnegative("Custo unitário deve ser maior ou igual a 0")
    .nullable()
    .optional(),
  notes: z.string().trim().max(500).optional(),
});

export const adjustBatchSchema = z.object({
  physicalCountedQty: z.number().nonnegative("Quantidade contada deve ser maior ou igual a 0"),
  reason: z.string().trim().min(1, "A justificativa do ajuste é obrigatória.").max(500),
  approvedByManagerId: z.string().uuid("ID do gestor aprovador inválido").optional(),
});

const booleanFilter = z
  .union([z.boolean(), z.enum(["true", "false"])])
  .transform((val) => (typeof val === "boolean" ? val : val === "true"))
  .optional();

export const queryBatchSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  itemId: z.string().uuid().optional(),
  supplierId: z.string().uuid().optional(),
  manufacturerId: z.string().uuid().optional(),
  status: z.nativeEnum(BatchStatus).optional(),
  expiringBefore: isoDateOnlyToDateSchema("Data inválida (use YYYY-MM-DD)").optional(),
  expiringAfter: isoDateOnlyToDateSchema("Data inválida (use YYYY-MM-DD)").optional(),
  onlyAvailable: booleanFilter,
  includeDeleted: booleanFilter,
  sortBy: z
    .enum(["expirationDate", "createdAt", "batchCode", "quantityAvailable", "status"])
    .default("expirationDate")
    .optional(),
  sortOrder: z.enum(["asc", "desc"]).default("asc").optional(),
});

export const deepSearchBatchSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  query: z.string().optional(),
  batchCode: z.string().optional(),
  itemId: z.string().uuid().optional(),
  supplierId: z.string().uuid().optional(),
  manufacturerId: z.string().uuid().optional(),
  status: z.nativeEnum(BatchStatus).optional(),
  expiringBefore: isoDateOnlyToDateSchema("Data inválida (use YYYY-MM-DD)").optional(),
  expiringAfter: isoDateOnlyToDateSchema("Data inválida (use YYYY-MM-DD)").optional(),
  onlyAvailable: booleanFilter,
  includeDeleted: booleanFilter,
  sortBy: z
    .enum(["expirationDate", "createdAt", "batchCode", "quantityAvailable", "status"])
    .default("expirationDate")
    .optional(),
  sortOrder: z.enum(["asc", "desc"]).default("asc").optional(),
});

const allowedTransitions: Record<BatchStatus, readonly ("QUARANTINED" | "RELEASED" | "EXPIRED")[]> =
  {
    OPEN: ["QUARANTINED", "RELEASED", "EXPIRED"],
    QUARANTINED: ["RELEASED", "EXPIRED"],
    RELEASED: ["QUARANTINED", "EXPIRED"],
    CONSUMED: [],
    EXPIRED: [],
  };

export function assertValidBatchStatusTransition(
  current: BatchStatus,
  target: "QUARANTINED" | "RELEASED" | "EXPIRED",
  expirationDate?: Date | IsoDateOnly | null
): void {
  const allowed = allowedTransitions[current];
  if (!allowed.includes(target)) {
    throw badRequest(
      `Não é possível alterar o status do lote de ${current} para ${target}.`,
      "Transição de Status Inválida"
    );
  }

  if (target === "RELEASED" && isDateOnlyExpired(expirationDate)) {
    throw badRequest("Não é possível liberar um lote com validade expirada.", "Lote Vencido");
  }
}

export type CreateBatchInput = z.infer<typeof createBatchSchema>;
export type UpdateBatchInput = z.infer<typeof updateBatchSchema>;
export type QuarantineBatchInput = z.infer<typeof quarantineBatchSchema>;
export type ReleaseBatchInput = z.infer<typeof releaseBatchSchema>;
export type ExpireBatchInput = z.infer<typeof expireBatchSchema>;
export type ReceiveBatchInput = z.infer<typeof receiveBatchSchema>;
export type AdjustBatchInput = z.infer<typeof adjustBatchSchema>;
export type QueryBatchInput = z.infer<typeof queryBatchSchema>;
export type DeepSearchBatchInput = z.infer<typeof deepSearchBatchSchema>;
