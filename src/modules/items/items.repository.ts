import { AuditEntity, Prisma } from "../../generated/prisma/client";
import { AuditAction, auditService } from "../../shared/audit";
import { prisma } from "../../shared/db/prisma";
import { toIsoDateOnly } from "../../shared/utils/date";
import type {
  CreateItemInput,
  DeepSearchItemInput,
  QueryItemInput,
  UpdateItemInput,
} from "./items.schema";

const defaultItemSelect = {
  id: true,
  identifier: true,
  gtin: true,
  name: true,
  description: true,
  itemTypeId: true,
  unitOfMeasurement: true,
  unitSize: true,
  isActive: true,
  attributes: true,
  manufacturerId: true,
  supplierId: true,
  version: true,
  isDeleted: true,
  deletedAt: true,
  createdByUserId: true,
  updatedByUserId: true,
  createdAt: true,
  updatedAt: true,
  itemType: {
    select: { id: true, slug: true, title: true },
  },
  manufacturer: {
    select: { id: true, name: true, tradeName: true },
  },
  supplier: {
    select: { id: true, name: true, tradeName: true },
  },
  _count: {
    select: { batches: true, inventory: true, movements: true, requests: true },
  },
} as const;

function buildItemAuditAfter(record: {
  identifier: string;
  gtin: string | null;
  name: string;
  description: string | null;
  itemTypeId: string | null;
  unitOfMeasurement: string;
  unitSize: Prisma.Decimal | null;
  isActive: boolean;
  attributes: Prisma.JsonValue;
  manufacturerId: string | null;
  supplierId: string | null;
}) {
  return {
    identifier: record.identifier,
    gtin: record.gtin,
    name: record.name,
    description: record.description,
    itemTypeId: record.itemTypeId,
    unitOfMeasurement: record.unitOfMeasurement,
    unitSize: record.unitSize?.toString(),
    isActive: record.isActive,
    attributes: record.attributes,
    manufacturerId: record.manufacturerId,
    supplierId: record.supplierId,
  };
}

export const itemRepository = {
  async findMany(query: QueryItemInput) {
    const {
      page = 1,
      limit = 20,
      search,
      itemTypeId,
      manufacturerId,
      supplierId,
      isActive,
      includeDeleted = false,
      sortBy = "name",
      sortOrder = "asc",
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ItemWhereInput = {
      ...(!includeDeleted && { isDeleted: false }),
      ...(itemTypeId && { itemTypeId }),
      ...(manufacturerId && { manufacturerId }),
      ...(supplierId && { supplierId }),
      ...(typeof isActive === "boolean" && { isActive }),
      ...(search && {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { identifier: { contains: search, mode: "insensitive" } },
          { gtin: { contains: search } },
          { description: { contains: search, mode: "insensitive" } },
          { unitOfMeasurement: { contains: search, mode: "insensitive" } },
        ],
      }),
    };

    const orderBy: Prisma.ItemOrderByWithRelationInput = {
      [sortBy]: sortOrder,
    };

    const [total, data] = await Promise.all([
      prisma.item.count({ where }),
      prisma.item.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: defaultItemSelect,
      }),
    ]);

    return { total, page, limit, totalPages: Math.ceil(total / limit), data };
  },

  async deepSearch(query: DeepSearchItemInput) {
    const {
      page = 1,
      limit = 20,
      query: searchTerm,
      identifier,
      gtin,
      name,
      itemTypeId,
      manufacturerId,
      supplierId,
      unitOfMeasurement,
      isActive,
      includeDeleted = false,
      sortBy = "name",
      sortOrder = "asc",
    } = query;

    const skip = (page - 1) * limit;
    const andConditions: Prisma.ItemWhereInput[] = includeDeleted ? [] : [{ isDeleted: false }];

    if (identifier) {
      andConditions.push({ identifier: { contains: identifier, mode: "insensitive" } });
    }

    if (gtin) {
      const cleanGtin = gtin.replace(/\D/g, "");
      andConditions.push({
        OR: [
          { gtin: { contains: gtin } },
          ...(cleanGtin ? [{ gtin: { contains: cleanGtin } }] : []),
        ],
      });
    }

    if (name) {
      andConditions.push({ name: { contains: name, mode: "insensitive" } });
    }

    if (itemTypeId) andConditions.push({ itemTypeId });
    if (manufacturerId) andConditions.push({ manufacturerId });
    if (supplierId) andConditions.push({ supplierId });

    if (unitOfMeasurement) {
      andConditions.push({
        unitOfMeasurement: { contains: unitOfMeasurement, mode: "insensitive" },
      });
    }

    if (typeof isActive === "boolean") {
      andConditions.push({ isActive });
    }

    if (searchTerm) {
      const digits = searchTerm.replace(/\D/g, "");
      andConditions.push({
        OR: [
          { name: { contains: searchTerm, mode: "insensitive" } },
          { identifier: { contains: searchTerm, mode: "insensitive" } },
          { gtin: { contains: searchTerm } },
          ...(digits ? [{ gtin: { contains: digits } }] : []),
          { description: { contains: searchTerm, mode: "insensitive" } },
          { unitOfMeasurement: { contains: searchTerm, mode: "insensitive" } },
          { itemType: { title: { contains: searchTerm, mode: "insensitive" } } },
          { manufacturer: { name: { contains: searchTerm, mode: "insensitive" } } },
          { supplier: { name: { contains: searchTerm, mode: "insensitive" } } },
        ],
      });
    }

    const where: Prisma.ItemWhereInput = { AND: andConditions };
    const orderBy: Prisma.ItemOrderByWithRelationInput = { [sortBy]: sortOrder };

    const [total, data] = await Promise.all([
      prisma.item.count({ where }),
      prisma.item.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: defaultItemSelect,
      }),
    ]);

    return { total, page, limit, totalPages: Math.ceil(total / limit), data };
  },

  async findById(id: string, includeDeleted = false) {
    return prisma.item.findFirst({
      where: includeDeleted ? { id } : { id, isDeleted: false },
      select: defaultItemSelect,
    });
  },

  async findByIdentifier(identifier: string) {
    return prisma.item.findFirst({
      where: { identifier },
      select: { id: true, identifier: true, isDeleted: true },
    });
  },

  async findByGtin(gtin: string) {
    return prisma.item.findFirst({
      where: { gtin },
      select: { id: true, gtin: true, isDeleted: true },
    });
  },

  async create(data: CreateItemInput, createdByUserId?: string) {
    return prisma.$transaction(async (tx) => {
      const created = await tx.item.create({
        data: {
          identifier: data.identifier,
          gtin: data.gtin || null,
          name: data.name,
          description: data.description || null,
          itemTypeId: data.itemTypeId || null,
          unitOfMeasurement: data.unitOfMeasurement,
          unitSize:
            data.unitSize !== undefined && data.unitSize !== null
              ? new Prisma.Decimal(data.unitSize)
              : null,
          isActive: data.isActive !== undefined ? data.isActive : true,
          attributes: data.attributes ? (data.attributes as Prisma.InputJsonObject) : Prisma.DbNull,
          manufacturerId: data.manufacturerId || null,
          supplierId: data.supplierId || null,
          createdByUserId: createdByUserId || null,
        },
        select: defaultItemSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Item,
        entityId: created.id,
        entityName: created.name,
        action: AuditAction.ITEM_CREATED,
        after: buildItemAuditAfter(created),
      });

      return created;
    });
  },

  async update(
    id: string,
    data: UpdateItemInput,
    existingState: Record<string, unknown>,
    updatedByUserId?: string
  ) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.item.update({
        where: { id },
        data: {
          ...(data.identifier !== undefined && { identifier: data.identifier }),
          ...(data.gtin !== undefined && { gtin: data.gtin || null }),
          ...(data.name !== undefined && { name: data.name }),
          ...(data.description !== undefined && { description: data.description || null }),
          ...(data.itemTypeId !== undefined && { itemTypeId: data.itemTypeId || null }),
          ...(data.unitOfMeasurement !== undefined && {
            unitOfMeasurement: data.unitOfMeasurement,
          }),
          ...(data.unitSize !== undefined && {
            unitSize: data.unitSize !== null ? new Prisma.Decimal(data.unitSize) : null,
          }),
          ...(data.isActive !== undefined && { isActive: data.isActive }),
          ...(data.attributes !== undefined && {
            attributes: data.attributes
              ? (data.attributes as Prisma.InputJsonObject)
              : Prisma.DbNull,
          }),
          ...(data.manufacturerId !== undefined && {
            manufacturerId: data.manufacturerId || null,
          }),
          ...(data.supplierId !== undefined && { supplierId: data.supplierId || null }),
          updatedByUserId: updatedByUserId || null,
          version: { increment: 1 },
        },
        select: defaultItemSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Item,
        entityId: updated.id,
        entityName: updated.name,
        action: AuditAction.ITEM_UPDATED,
        before: existingState,
        after: buildItemAuditAfter(updated),
      });

      return updated;
    });
  },

  async updateAttributes(
    id: string,
    attributes: Record<string, unknown> | null,
    existingState: Record<string, unknown>,
    updatedByUserId: string
  ) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.item.update({
        where: { id },
        data: {
          attributes: attributes ? (attributes as Prisma.InputJsonObject) : Prisma.DbNull,
          updatedByUserId,
          version: { increment: 1 },
        },
        select: defaultItemSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Item,
        entityId: updated.id,
        entityName: updated.name,
        action: AuditAction.ITEM_UPDATED,
        before: existingState,
        after: buildItemAuditAfter(updated),
      });

      return updated;
    });
  },

  async softDelete(id: string, existingState: Record<string, unknown>, deletedByUserId: string) {
    return prisma.$transaction(async (tx) => {
      const deleted = await tx.item.update({
        where: { id },
        data: {
          isDeleted: true,
          isActive: false,
          deletedAt: new Date(),
          deletedByUserId,
        },
        select: defaultItemSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Item,
        entityId: id,
        entityName: deleted.name,
        action: AuditAction.ITEM_DELETED,
        before: existingState,
      });

      return deleted;
    });
  },

  async restore(id: string, existingState: Record<string, unknown>, updatedByUserId: string) {
    return prisma.$transaction(async (tx) => {
      const restored = await tx.item.update({
        where: { id },
        data: {
          isDeleted: false,
          isActive: true,
          deletedAt: null,
          deletedByUserId: null,
          updatedByUserId,
        },
        select: defaultItemSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Item,
        entityId: restored.id,
        entityName: restored.name,
        action: AuditAction.ITEM_RESTORED,
        before: existingState,
        after: { ...buildItemAuditAfter(restored), isDeleted: restored.isDeleted },
      });

      return restored;
    });
  },

  async setActiveStatus(
    id: string,
    isActive: boolean,
    existingState: Record<string, unknown>,
    updatedByUserId: string
  ) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.item.update({
        where: { id },
        data: {
          isActive,
          updatedByUserId,
        },
        select: defaultItemSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Item,
        entityId: updated.id,
        entityName: updated.name,
        action: isActive ? AuditAction.ITEM_ACTIVATED : AuditAction.ITEM_DEACTIVATED,
        before: existingState,
        after: buildItemAuditAfter(updated),
      });

      return updated;
    });
  },

  async findBatchesByItemId(itemId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where: Prisma.BatchWhereInput = {
      itemId,
      isDeleted: false,
    };

    const [total, data] = await Promise.all([
      prisma.batch.count({ where }),
      prisma.batch.findMany({
        where,
        skip,
        take: limit,
        orderBy: { expirationDate: "asc" },
        select: {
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
          supplier: { select: { id: true, name: true, tradeName: true } },
          manufacturer: { select: { id: true, name: true, tradeName: true } },
          createdAt: true,
          updatedAt: true,
        },
      }),
    ]);

    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      data: data.map((batch) => ({
        ...batch,
        expirationDate: batch.expirationDate ? toIsoDateOnly(batch.expirationDate) : null,
      })),
    };
  },
};
