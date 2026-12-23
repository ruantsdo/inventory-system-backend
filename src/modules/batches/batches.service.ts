import { Prisma } from "../../generated/prisma/client";
import { BatchStatus } from "../../generated/prisma/enums";
import { AuditAction } from "../../shared/audit";
import { badRequest, conflict, forbidden, notFound } from "../../shared/errors/AppError";
import { userHasPermission } from "../../shared/middleware/authorize";
import type { IsoDateOnly } from "../../shared/types/api.contracts";
import {
  getStartOfTodayUtc,
  isDateOnlyAfterToday,
  isDateOnlyExpired,
  toIsoDateOnly,
} from "../../shared/utils/date";
import { itemRepository } from "../items/items.repository";
import { manufacturerRepository } from "../manufacturers/manufacturers.repository";
import { supplierRepository } from "../suppliers/suppliers.repository";
import { batchRepository } from "./batches.repository";
import {
  type AdjustBatchInput,
  type CreateBatchInput,
  type DeepSearchBatchInput,
  type ExpireBatchInput,
  type QuarantineBatchInput,
  type QueryBatchInput,
  type ReceiveBatchInput,
  type ReleaseBatchInput,
  type UpdateBatchInput,
  assertValidBatchStatusTransition,
} from "./batches.schema";

function buildBatchStateSnapshot(existing: {
  itemId: string;
  supplierId: string | null;
  manufacturerId: string | null;
  batchCode: string | null;
  expirationDate: Date | IsoDateOnly | null;
  quantityReceived: { toString(): string };
  quantityAvailable: { toString(): string };
  unitCost: { toString(): string } | null;
  status: BatchStatus;
}) {
  return {
    itemId: existing.itemId,
    supplierId: existing.supplierId,
    manufacturerId: existing.manufacturerId,
    batchCode: existing.batchCode,
    expirationDate: existing.expirationDate ? toIsoDateOnly(existing.expirationDate) : null,
    quantityReceived: existing.quantityReceived.toString(),
    quantityAvailable: existing.quantityAvailable.toString(),
    unitCost: existing.unitCost?.toString() ?? null,
    status: existing.status,
  };
}

async function ensureRelationsExist(refs: {
  itemId?: string | undefined;
  supplierId?: string | null | undefined;
  manufacturerId?: string | null | undefined;
}) {
  let item: Awaited<ReturnType<typeof itemRepository.findById>> = null;
  if (refs.itemId) {
    item = await itemRepository.findById(refs.itemId);
    if (!item) {
      throw notFound("Item não encontrado.", "Item não existe");
    }
  }

  if (refs.supplierId) {
    const supplier = await supplierRepository.findById(refs.supplierId);
    if (!supplier) {
      throw notFound("Fornecedor não encontrado.", "Fornecedor não existe");
    }
  }

  if (refs.manufacturerId) {
    const manufacturer = await manufacturerRepository.findById(refs.manufacturerId);
    if (!manufacturer) {
      throw notFound("Fabricante não encontrado.", "Fabricante não existe");
    }
  }

  return { item };
}

export const batchService = {
  async getAll(query: QueryBatchInput) {
    return batchRepository.findMany(query);
  },

  async getAvailable(query: QueryBatchInput) {
    return batchRepository.findAvailable(query, getStartOfTodayUtc());
  },

  async expireOverdueBatches() {
    return batchRepository.expireOverdueBatches(getStartOfTodayUtc());
  },

  async deepSearch(query: DeepSearchBatchInput) {
    return batchRepository.deepSearch(query);
  },

  async getById(id: string) {
    const batch = await batchRepository.findById(id);
    if (!batch) {
      throw notFound("Lote não encontrado.", "Lote não existe");
    }
    return batch;
  },

  async create(data: CreateBatchInput, userId: string) {
    const { item } = await ensureRelationsExist({
      itemId: data.itemId,
      supplierId: data.supplierId,
      manufacturerId: data.manufacturerId,
    });

    if (item && item.itemType?.slug !== "equipamento" && !data.expirationDate) {
      throw badRequest(
        "A data de validade é obrigatória para itens que não são equipamentos.",
        "Data de Validade Obrigatória"
      );
    }

    if (data.batchCode) {
      const duplicate = await batchRepository.findActiveByItemAndCode(data.itemId, data.batchCode);
      if (duplicate) {
        throw conflict(
          "Já existe um lote ativo com este código para o item informado.",
          "Código de Lote Duplicado"
        );
      }
    }

    const statusOverride = isDateOnlyExpired(data.expirationDate) ? BatchStatus.EXPIRED : undefined;
    return batchRepository.create(data, userId, statusOverride);
  },

  async update(id: string, data: UpdateBatchInput, userId: string, activeFacilityId?: string) {
    const existing = await batchRepository.findById(id);
    if (!existing) {
      throw notFound("Lote não encontrado.", "Lote não existe");
    }

    const isExpiredBatch =
      existing.status === BatchStatus.EXPIRED || isDateOnlyExpired(existing.expirationDate);

    if (isExpiredBatch) {
      const canUpdateExpired = await userHasPermission(
        userId,
        activeFacilityId,
        "batches.update_expired_date"
      );
      if (!canUpdateExpired) {
        throw forbidden(
          "Você não possui permissão para alterar a data de validade de um lote vencido.",
          "Lote Vencido"
        );
      }

      const hasForbiddenFields =
        data.supplierId !== undefined ||
        data.manufacturerId !== undefined ||
        data.batchCode !== undefined ||
        data.unitCost !== undefined;
      if (hasForbiddenFields) {
        throw badRequest(
          "Em lotes vencidos, apenas a data de validade pode ser alterada.",
          "Operação Inválida"
        );
      }

      if (data.expirationDate === undefined) {
        throw badRequest(
          "Informe a nova data de validade para atualizar um lote vencido.",
          "Data de Validade Obrigatória"
        );
      }

      if (data.expirationDate === null) {
        const item = await itemRepository.findById(existing.itemId);
        if (item && item.itemType?.slug !== "equipamento") {
          throw badRequest(
            "A data de validade é obrigatória para itens que não são equipamentos.",
            "Data de Validade Obrigatória"
          );
        }
      }

      const statusOverride = isDateOnlyExpired(data.expirationDate)
        ? BatchStatus.EXPIRED
        : BatchStatus.OPEN;
      const existingState = buildBatchStateSnapshot(existing);
      return batchRepository.update(
        id,
        { expirationDate: data.expirationDate },
        existingState,
        userId,
        statusOverride
      );
    }

    const canUpdate = await userHasPermission(userId, activeFacilityId, "batches.update");
    if (!canUpdate) {
      throw forbidden("Você não possui permissão para editar lotes.", "Acesso negado");
    }

    await ensureRelationsExist({
      supplierId: data.supplierId,
      manufacturerId: data.manufacturerId,
    });

    if (data.expirationDate === null) {
      const item = await itemRepository.findById(existing.itemId);
      if (item && item.itemType?.slug !== "equipamento") {
        throw badRequest(
          "A data de validade é obrigatória para itens que não são equipamentos.",
          "Data de Validade Obrigatória"
        );
      }
    }

    if (data.batchCode && data.batchCode !== existing.batchCode) {
      const duplicate = await batchRepository.findActiveByItemAndCode(
        existing.itemId,
        data.batchCode
      );
      if (duplicate && duplicate.id !== id) {
        throw conflict(
          "Já existe outro lote ativo com este código para este item.",
          "Código de Lote Duplicado"
        );
      }
    }

    const statusOverride =
      data.expirationDate !== undefined && isDateOnlyExpired(data.expirationDate)
        ? BatchStatus.EXPIRED
        : undefined;
    const existingState = buildBatchStateSnapshot(existing);
    return batchRepository.update(id, data, existingState, userId, statusOverride);
  },

  async delete(id: string, userId: string) {
    const existing = await batchRepository.findById(id);
    if (!existing) {
      throw notFound("Lote não encontrado.", "Lote não existe");
    }

    if (
      existing._count &&
      (existing._count.inventory > 0 ||
        existing._count.movements > 0 ||
        existing._count.itemRequests > 0)
    ) {
      throw badRequest(
        "Não é possível excluir um lote que possui saldo em estoque, movimentações ou solicitações vinculadas.",
        "Lote com Vínculos"
      );
    }

    const existingState = buildBatchStateSnapshot(existing);
    return batchRepository.softDelete(id, existingState, userId);
  },

  async restore(id: string, userId: string) {
    const existing = await batchRepository.findById(id, true);
    if (!existing) {
      throw notFound("Lote não encontrado.", "Lote não existe");
    }

    if (!existing.isDeleted) {
      throw badRequest("Este lote não está excluído.", "Operação Inválida");
    }

    if (existing.batchCode) {
      const duplicate = await batchRepository.findActiveByItemAndCode(
        existing.itemId,
        existing.batchCode
      );
      if (duplicate && duplicate.id !== id) {
        throw conflict(
          "Já existe outro lote ativo com este código para este item.",
          "Código de Lote Duplicado"
        );
      }
    }

    const existingState = {
      ...buildBatchStateSnapshot(existing),
      isDeleted: existing.isDeleted,
    };

    return batchRepository.restore(id, existingState, userId);
  },

  async quarantine(id: string, data: QuarantineBatchInput, userId: string) {
    const existing = await batchRepository.findById(id);
    if (!existing) {
      throw notFound("Lote não encontrado.", "Lote não existe");
    }

    assertValidBatchStatusTransition(existing.status, BatchStatus.QUARANTINED);

    const existingState = buildBatchStateSnapshot(existing);
    const metadata: Record<string, unknown> = {
      reason: data.reason,
      ...(data.temperatureRecorded !== undefined && {
        temperatureRecorded: data.temperatureRecorded,
      }),
      ...(data.batchInspectionReportId && {
        batchInspectionReportId: data.batchInspectionReportId,
      }),
    };

    return batchRepository.transitionStatus(
      id,
      BatchStatus.QUARANTINED,
      AuditAction.STOCK_BATCH_QUARANTINED,
      existingState,
      userId,
      metadata
    );
  },

  async release(id: string, data: ReleaseBatchInput, userId: string) {
    const existing = await batchRepository.findById(id);
    if (!existing) {
      throw notFound("Lote não encontrado.", "Lote não existe");
    }

    assertValidBatchStatusTransition(
      existing.status,
      BatchStatus.RELEASED,
      existing.expirationDate
    );

    const existingState = buildBatchStateSnapshot(existing);
    return batchRepository.transitionStatus(
      id,
      BatchStatus.RELEASED,
      AuditAction.STOCK_BATCH_RELEASED,
      existingState,
      userId,
      data.reason ? { reason: data.reason } : undefined
    );
  },

  async expire(id: string, data: ExpireBatchInput, userId: string) {
    const existing = await batchRepository.findById(id);
    if (!existing) {
      throw notFound("Lote não encontrado.", "Lote não existe");
    }

    assertValidBatchStatusTransition(existing.status, BatchStatus.EXPIRED);

    if (existing.expirationDate && isDateOnlyAfterToday(existing.expirationDate)) {
      if (!data.expirationDate) {
        throw badRequest(
          "Informe uma nova data de validade menor ou igual à data atual para marcar este lote como vencido.",
          "Data de Validade Obrigatória"
        );
      }
    }
    if (data.expirationDate && isDateOnlyAfterToday(data.expirationDate)) {
      throw badRequest(
        "A data de validade de um lote vencido deve ser menor ou igual à data atual.",
        "Data de Validade Inválida"
      );
    }

    const existingState = buildBatchStateSnapshot(existing);
    return batchRepository.transitionStatus(
      id,
      BatchStatus.EXPIRED,
      AuditAction.STOCK_BATCH_EXPIRED,
      existingState,
      userId,
      data.reason ? { reason: data.reason } : undefined,
      data.expirationDate ? { expirationDate: data.expirationDate } : undefined
    );
  },

  async receive(id: string, data: ReceiveBatchInput, userId: string) {
    const existing = await batchRepository.findById(id);
    if (!existing) {
      throw notFound("Lote não encontrado.", "Lote não existe");
    }

    if (existing.status === BatchStatus.EXPIRED || existing.status === BatchStatus.CONSUMED) {
      throw badRequest(
        `Não é possível registrar recebimento em um lote com status ${existing.status}.`,
        "Operação Inválida"
      );
    }

    // shortcut: consumed qty inferred from quantityReceived - quantityAvailable until movements module exists
    const newReceived = new Prisma.Decimal(data.quantity);
    const delta = newReceived.minus(existing.quantityReceived);
    const newAvailable = existing.quantityAvailable.plus(delta);

    if (newAvailable.lessThan(0)) {
      throw badRequest(
        "A quantidade recebida não pode ser menor que a quantidade já movimentada do lote.",
        "Quantidade Inválida"
      );
    }

    const existingState = buildBatchStateSnapshot(existing);
    return batchRepository.receive(id, data, existingState, userId, {
      newReceived,
      newAvailable,
      delta,
      expectedReceived: existing.quantityReceived,
      expectedAvailable: existing.quantityAvailable,
    });
  },

  async adjust(id: string, data: AdjustBatchInput, userId: string) {
    const existing = await batchRepository.findById(id);
    if (!existing) {
      throw notFound("Lote não encontrado.", "Lote não existe");
    }

    if (existing.status === BatchStatus.EXPIRED) {
      throw badRequest("Não é possível ajustar a quantidade de um lote expirado.", "Lote Vencido");
    }

    let newStatus: BatchStatus = existing.status;
    if (data.physicalCountedQty === 0 && existing.status === BatchStatus.RELEASED) {
      newStatus = BatchStatus.CONSUMED;
    } else if (data.physicalCountedQty > 0 && existing.status === BatchStatus.CONSUMED) {
      if (isDateOnlyExpired(existing.expirationDate)) {
        throw badRequest("Não é possível reativar um lote vencido.", "Lote Vencido");
      }
      newStatus = BatchStatus.RELEASED;
    }

    const existingState = buildBatchStateSnapshot(existing);
    const metadata: Record<string, unknown> = {
      reason: data.reason,
      physicalCountedQty: data.physicalCountedQty,
      systemExpectedQty: Number(existing.quantityAvailable),
      ...(data.approvedByManagerId && { approvedByManagerId: data.approvedByManagerId }),
    };

    return batchRepository.adjust(
      id,
      data.physicalCountedQty,
      newStatus,
      existingState,
      userId,
      metadata
    );
  },
};
