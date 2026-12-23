import { AuditEntity, AuditOrigin, BatchStatus, Prisma } from "../../generated/prisma/client";
import { AuditAction, type AuditActionType, auditService } from "../../shared/audit";
import { prisma } from "../../shared/db/prisma";
import { conflict } from "../../shared/errors/AppError";
import { toIsoDateOnly } from "../../shared/utils/date";
import type {
  CreateBatchInput,
  DeepSearchBatchInput,
  QueryBatchInput,
  ReceiveBatchInput,
  UpdateBatchInput,
} from "./batches.schema";

const defaultBatchSelect = {
  id: true,
  itemId: true,
  supplierId: true,
  manufacturerId: true,
  batchCode: true,
  expirationDate: true,
  quantityReceived: true,
  quantityAvailable: true,
  unitCost: true,
  status: true,
  createdByUserId: true,
  updatedByUserId: true,
  isDeleted: true,
  deletedAt: true,
  deletedByUserId: true,
  createdAt: true,
  updatedAt: true,
  item: {
    select: { id: true, identifier: true, name: true, unitOfMeasurement: true },
  },
  supplier: {
    select: { id: true, name: true, tradeName: true },
  },
  manufacturer: {
    select: { id: true, name: true, tradeName: true },
  },
  _count: {
    select: { inventory: true, movements: true, itemRequests: true },
  },
} as const;

function serializeBatch<T extends { expirationDate: Date | null }>(batch: T) {
  return {
    ...batch,
    expirationDate: batch.expirationDate ? toIsoDateOnly(batch.expirationDate) : null,
  };
}

function buildBatchAuditAfter(record: {
  itemId: string;
  supplierId: string | null;
  manufacturerId: string | null;
  batchCode: string | null;
  expirationDate: Date | null;
  quantityReceived: Prisma.Decimal;
  quantityAvailable: Prisma.Decimal;
  unitCost: Prisma.Decimal | null;
  status: BatchStatus;
}) {
  return {
    itemId: record.itemId,
    supplierId: record.supplierId,
    manufacturerId: record.manufacturerId,
    batchCode: record.batchCode,
    expirationDate: record.expirationDate ? toIsoDateOnly(record.expirationDate) : null,
    quantityReceived: record.quantityReceived.toString(),
    quantityAvailable: record.quantityAvailable.toString(),
    unitCost: record.unitCost?.toString() ?? null,
    status: record.status,
  };
}

export const batchRepository = {
  async findMany(query: QueryBatchInput) {
    const {
      page = 1,
      limit = 20,
      search,
      itemId,
      supplierId,
      manufacturerId,
      status,
      expiringBefore,
      expiringAfter,
      onlyAvailable,
      includeDeleted = false,
      sortBy = "expirationDate",
      sortOrder = "asc",
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.BatchWhereInput = {
      ...(!includeDeleted && { isDeleted: false }),
      ...(itemId && { itemId }),
      ...(supplierId && { supplierId }),
      ...(manufacturerId && { manufacturerId }),
      ...(status && { status }),
      ...(onlyAvailable && { quantityAvailable: { gt: new Prisma.Decimal(0) } }),
      ...(expiringBefore || expiringAfter
        ? {
            expirationDate: {
              ...(expiringBefore && { lte: expiringBefore }),
              ...(expiringAfter && { gte: expiringAfter }),
            },
          }
        : {}),
      ...(search && {
        OR: [
          { batchCode: { contains: search, mode: "insensitive" } },
          { item: { name: { contains: search, mode: "insensitive" } } },
          { item: { identifier: { contains: search, mode: "insensitive" } } },
          { supplier: { name: { contains: search, mode: "insensitive" } } },
          { manufacturer: { name: { contains: search, mode: "insensitive" } } },
        ],
      }),
    };

    const orderBy: Prisma.BatchOrderByWithRelationInput = {
      [sortBy]: sortOrder,
    };

    const [total, data] = await Promise.all([
      prisma.batch.count({ where }),
      prisma.batch.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: defaultBatchSelect,
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      data: data.map(serializeBatch),
    };
  },

  async deepSearch(query: DeepSearchBatchInput) {
    const {
      page = 1,
      limit = 20,
      query: searchTerm,
      batchCode,
      itemId,
      supplierId,
      manufacturerId,
      status,
      expiringBefore,
      expiringAfter,
      onlyAvailable,
      includeDeleted = false,
      sortBy = "expirationDate",
      sortOrder = "asc",
    } = query;

    const skip = (page - 1) * limit;
    const andConditions: Prisma.BatchWhereInput[] = includeDeleted ? [] : [{ isDeleted: false }];

    if (batchCode) {
      andConditions.push({ batchCode: { contains: batchCode, mode: "insensitive" } });
    }
    if (itemId) andConditions.push({ itemId });
    if (supplierId) andConditions.push({ supplierId });
    if (manufacturerId) andConditions.push({ manufacturerId });
    if (status) andConditions.push({ status });
    if (onlyAvailable) {
      andConditions.push({ quantityAvailable: { gt: new Prisma.Decimal(0) } });
    }
    if (expiringBefore || expiringAfter) {
      andConditions.push({
        expirationDate: {
          ...(expiringBefore && { lte: expiringBefore }),
          ...(expiringAfter && { gte: expiringAfter }),
        },
      });
    }
    if (searchTerm) {
      andConditions.push({
        OR: [
          { batchCode: { contains: searchTerm, mode: "insensitive" } },
          { item: { name: { contains: searchTerm, mode: "insensitive" } } },
          { item: { identifier: { contains: searchTerm, mode: "insensitive" } } },
          { supplier: { name: { contains: searchTerm, mode: "insensitive" } } },
          { manufacturer: { name: { contains: searchTerm, mode: "insensitive" } } },
        ],
      });
    }

    const where: Prisma.BatchWhereInput = { AND: andConditions };
    const orderBy: Prisma.BatchOrderByWithRelationInput = { [sortBy]: sortOrder };

    const [total, data] = await Promise.all([
      prisma.batch.count({ where }),
      prisma.batch.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: defaultBatchSelect,
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      data: data.map(serializeBatch),
    };
  },

  async findAvailable(query: QueryBatchInput, startOfToday: Date) {
    const {
      page = 1,
      limit = 20,
      search,
      itemId,
      supplierId,
      manufacturerId,
      status,
      expiringBefore,
      expiringAfter,
      sortBy = "expirationDate",
      sortOrder = "asc",
    } = query;
    const skip = (page - 1) * limit;

    const andConditions: Prisma.BatchWhereInput[] = [
      { isDeleted: false },
      { quantityAvailable: { gt: new Prisma.Decimal(0) } },
      { status: { not: BatchStatus.EXPIRED } },
      {
        OR: [{ expirationDate: null }, { expirationDate: { gte: startOfToday } }],
      },
    ];

    if (itemId) andConditions.push({ itemId });
    if (supplierId) andConditions.push({ supplierId });
    if (manufacturerId) andConditions.push({ manufacturerId });
    if (status) andConditions.push({ status });
    if (expiringBefore || expiringAfter) {
      andConditions.push({
        expirationDate: {
          ...(expiringBefore && { lte: expiringBefore }),
          ...(expiringAfter && { gte: expiringAfter }),
        },
      });
    }
    if (search) {
      andConditions.push({
        OR: [
          { batchCode: { contains: search, mode: "insensitive" } },
          { item: { name: { contains: search, mode: "insensitive" } } },
          { item: { identifier: { contains: search, mode: "insensitive" } } },
          { supplier: { name: { contains: search, mode: "insensitive" } } },
          { manufacturer: { name: { contains: search, mode: "insensitive" } } },
        ],
      });
    }

    const where: Prisma.BatchWhereInput = { AND: andConditions };
    const orderBy: Prisma.BatchOrderByWithRelationInput = { [sortBy]: sortOrder };

    const [total, data] = await Promise.all([
      prisma.batch.count({ where }),
      prisma.batch.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: defaultBatchSelect,
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      data: data.map(serializeBatch),
    };
  },

  async findById(id: string, includeDeleted = false) {
    const batch = await prisma.batch.findFirst({
      where: includeDeleted ? { id } : { id, isDeleted: false },
      select: defaultBatchSelect,
    });
    return batch ? serializeBatch(batch) : null;
  },

  async findActiveByItemAndCode(itemId: string, batchCode: string) {
    return prisma.batch.findFirst({
      where: { itemId, batchCode, isDeleted: false },
      select: { id: true, batchCode: true },
    });
  },

  async create(data: CreateBatchInput, createdByUserId?: string, statusOverride?: BatchStatus) {
    const qtyReceived = data.quantityReceived;
    const qtyAvailable = data.quantityAvailable ?? qtyReceived;

    return prisma.$transaction(async (tx) => {
      const created = await tx.batch.create({
        data: {
          itemId: data.itemId,
          supplierId: data.supplierId || null,
          manufacturerId: data.manufacturerId || null,
          batchCode: data.batchCode || null,
          expirationDate: data.expirationDate ?? null,
          quantityReceived: new Prisma.Decimal(qtyReceived),
          quantityAvailable: new Prisma.Decimal(qtyAvailable),
          unitCost:
            data.unitCost !== undefined && data.unitCost !== null
              ? new Prisma.Decimal(data.unitCost)
              : null,
          status: statusOverride ?? data.status ?? "OPEN",
          createdByUserId: createdByUserId || null,
        },
        select: defaultBatchSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Batch,
        entityId: created.id,
        entityName: created.batchCode ?? created.item.name,
        action: AuditAction.BATCH_CREATED,
        after: buildBatchAuditAfter(created),
      });

      return serializeBatch(created);
    });
  },

  async update(
    id: string,
    data: UpdateBatchInput,
    existingState: Record<string, unknown>,
    updatedByUserId?: string,
    statusOverride?: BatchStatus
  ) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.batch.update({
        where: { id },
        data: {
          ...(data.supplierId !== undefined && { supplierId: data.supplierId || null }),
          ...(data.manufacturerId !== undefined && {
            manufacturerId: data.manufacturerId || null,
          }),
          ...(data.batchCode !== undefined && { batchCode: data.batchCode || null }),
          ...(data.expirationDate !== undefined && { expirationDate: data.expirationDate }),
          ...(data.unitCost !== undefined && {
            unitCost: data.unitCost !== null ? new Prisma.Decimal(data.unitCost) : null,
          }),
          ...(statusOverride !== undefined && { status: statusOverride }),
          updatedByUserId: updatedByUserId || null,
        },
        select: defaultBatchSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Batch,
        entityId: updated.id,
        entityName: updated.batchCode ?? updated.item.name,
        action: AuditAction.BATCH_UPDATED,
        before: existingState,
        after: buildBatchAuditAfter(updated),
      });

      return serializeBatch(updated);
    });
  },

  async expireOverdueBatches(cutoff: Date): Promise<{ expiredCount: number }> {
    const expirableStatuses: BatchStatus[] = [
      BatchStatus.OPEN,
      BatchStatus.QUARANTINED,
      BatchStatus.RELEASED,
    ];

    const overdueBatches = await prisma.batch.findMany({
      where: {
        isDeleted: false,
        status: { in: expirableStatuses },
        expirationDate: { lt: cutoff },
      },
      select: defaultBatchSelect,
    });

    let expiredCount = 0;

    for (const batch of overdueBatches) {
      const changed = await prisma.$transaction(async (tx) => {
        const result = await tx.batch.updateMany({
          where: {
            id: batch.id,
            isDeleted: false,
            status: { in: expirableStatuses },
            expirationDate: { lt: cutoff },
          },
          data: { status: BatchStatus.EXPIRED },
        });

        if (result.count === 0) return false;

        const updated = await tx.batch.findUniqueOrThrow({
          where: { id: batch.id },
          select: defaultBatchSelect,
        });

        await auditService.record({
          tx,
          entity: AuditEntity.Batch,
          entityId: updated.id,
          entityName: updated.batchCode ?? updated.item.name,
          action: AuditAction.STOCK_BATCH_EXPIRED,
          before: buildBatchAuditAfter(batch),
          after: buildBatchAuditAfter(updated),
          origin: AuditOrigin.CRON,
          metadata: { reason: "Expiração automática por rotina diária" },
        });

        return true;
      });

      if (changed) expiredCount += 1;
    }

    return { expiredCount };
  },

  async softDelete(id: string, existingState: Record<string, unknown>, deletedByUserId: string) {
    return prisma.$transaction(async (tx) => {
      const deleted = await tx.batch.update({
        where: { id },
        data: {
          isDeleted: true,
          deletedAt: new Date(),
          deletedByUserId,
        },
        select: defaultBatchSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Batch,
        entityId: id,
        entityName: deleted.batchCode ?? deleted.item.name,
        action: AuditAction.BATCH_DELETED,
        before: existingState,
      });

      return serializeBatch(deleted);
    });
  },

  async restore(id: string, existingState: Record<string, unknown>, updatedByUserId: string) {
    return prisma.$transaction(async (tx) => {
      const restored = await tx.batch.update({
        where: { id },
        data: {
          isDeleted: false,
          deletedAt: null,
          deletedByUserId: null,
          updatedByUserId,
        },
        select: defaultBatchSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Batch,
        entityId: restored.id,
        entityName: restored.batchCode ?? restored.item.name,
        action: AuditAction.BATCH_RESTORED,
        before: existingState,
        after: { ...buildBatchAuditAfter(restored), isDeleted: restored.isDeleted },
      });

      return serializeBatch(restored);
    });
  },

  async transitionStatus(
    id: string,
    targetStatus: BatchStatus,
    action: AuditActionType,
    existingState: Record<string, unknown>,
    updatedByUserId: string,
    metadata?: Record<string, unknown>,
    extraData?: { expirationDate?: Date }
  ) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.batch.update({
        where: { id },
        data: {
          status: targetStatus,
          ...(extraData?.expirationDate !== undefined && {
            expirationDate: extraData.expirationDate,
          }),
          updatedByUserId,
        },
        select: defaultBatchSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Batch,
        entityId: updated.id,
        entityName: updated.batchCode ?? updated.item.name,
        action,
        before: existingState,
        after: buildBatchAuditAfter(updated),
        metadata,
      });

      return serializeBatch(updated);
    });
  },

  async receive(
    id: string,
    data: ReceiveBatchInput,
    existingState: Record<string, unknown>,
    updatedByUserId: string,
    quantities: {
      newReceived: Prisma.Decimal;
      newAvailable: Prisma.Decimal;
      delta: Prisma.Decimal;
      expectedReceived: Prisma.Decimal;
      expectedAvailable: Prisma.Decimal;
    }
  ) {
    return prisma.$transaction(async (tx) => {
      const result = await tx.batch.updateMany({
        where: {
          id,
          isDeleted: false,
          quantityReceived: quantities.expectedReceived,
          quantityAvailable: quantities.expectedAvailable,
        },
        data: {
          quantityReceived: quantities.newReceived,
          quantityAvailable: quantities.newAvailable,
          ...(data.unitCost !== undefined && {
            unitCost: data.unitCost !== null ? new Prisma.Decimal(data.unitCost) : null,
          }),
          updatedByUserId,
        },
      });

      if (result.count === 0) {
        throw conflict(
          "O saldo do lote foi alterado concorrentemente. Tente novamente.",
          "Conflito de Atualização"
        );
      }

      const updated = await tx.batch.findUniqueOrThrow({
        where: { id },
        select: defaultBatchSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Batch,
        entityId: updated.id,
        entityName: updated.batchCode ?? updated.item.name,
        action: AuditAction.BATCH_RECEIVED,
        before: existingState,
        after: buildBatchAuditAfter(updated),
        metadata: {
          quantity: data.quantity,
          delta: quantities.delta.toNumber(),
          ...(data.notes && { notes: data.notes }),
        },
      });

      return serializeBatch(updated);
    });
  },

  async adjust(
    id: string,
    newQuantityAvailable: number,
    newStatus: BatchStatus,
    existingState: Record<string, unknown>,
    updatedByUserId: string,
    metadata: Record<string, unknown>
  ) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.batch.update({
        where: { id },
        data: {
          quantityAvailable: new Prisma.Decimal(newQuantityAvailable),
          status: newStatus,
          updatedByUserId,
        },
        select: defaultBatchSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Batch,
        entityId: updated.id,
        entityName: updated.batchCode ?? updated.item.name,
        action: AuditAction.BATCH_ADJUSTED,
        before: existingState,
        after: buildBatchAuditAfter(updated),
        metadata,
      });

      return serializeBatch(updated);
    });
  },
};
