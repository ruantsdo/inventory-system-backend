import { AuditEntity, Prisma } from "../../generated/prisma/client";
import { AuditAction, auditService } from "../../shared/audit";
import { prisma } from "../../shared/db/prisma";
import type {
  CreateItemTypeInput,
  QueryItemTypeInput,
  UpdateItemTypeInput,
} from "./item-types.schema";

const defaultItemTypeSelect = {
  id: true,
  slug: true,
  title: true,
  description: true,
  attributesSchema: true,
  isDeleted: true,
  deletedAt: true,
  createdByUserId: true,
  updatedByUserId: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: {
      items: { where: { isDeleted: false } },
    },
  },
} as const;

function buildItemTypeAuditAfter(record: {
  slug: string;
  title: string;
  description: string | null;
  attributesSchema: Prisma.JsonValue;
}) {
  return {
    slug: record.slug,
    title: record.title,
    description: record.description,
    attributesSchema: record.attributesSchema,
  };
}

export const itemTypeRepository = {
  async findMany(query: QueryItemTypeInput) {
    const {
      page = 1,
      limit = 20,
      search,
      includeDeleted = false,
      sortBy = "title",
      sortOrder = "asc",
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ItemTypeWhereInput = {
      ...(!includeDeleted && { isDeleted: false }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: "insensitive" } },
          { slug: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
        ],
      }),
    };

    const orderBy: Prisma.ItemTypeOrderByWithRelationInput = {
      [sortBy]: sortOrder,
    };

    const [total, data] = await Promise.all([
      prisma.itemType.count({ where }),
      prisma.itemType.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: defaultItemTypeSelect,
      }),
    ]);

    return { total, page, limit, totalPages: Math.ceil(total / limit), data };
  },

  async findById(id: string, includeDeleted = false) {
    return prisma.itemType.findFirst({
      where: includeDeleted ? { id } : { id, isDeleted: false },
      select: defaultItemTypeSelect,
    });
  },

  async findBySlug(slug: string) {
    return prisma.itemType.findFirst({
      where: { slug },
      select: { id: true, slug: true, isDeleted: true },
    });
  },

  async create(data: CreateItemTypeInput, createdByUserId?: string) {
    return prisma.$transaction(async (tx) => {
      const created = await tx.itemType.create({
        data: {
          slug: data.slug,
          title: data.title,
          description: data.description || null,
          attributesSchema: data.attributesSchema
            ? (data.attributesSchema as Prisma.InputJsonObject)
            : Prisma.DbNull,
          createdByUserId: createdByUserId || null,
        },
        select: defaultItemTypeSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.ItemType,
        entityId: created.id,
        entityName: created.title,
        action: AuditAction.ITEM_TYPE_CREATED,
        after: buildItemTypeAuditAfter(created),
      });

      return created;
    });
  },

  async update(
    id: string,
    data: UpdateItemTypeInput,
    existingState: Record<string, unknown>,
    updatedByUserId?: string
  ) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.itemType.update({
        where: { id },
        data: {
          ...(data.slug !== undefined && { slug: data.slug }),
          ...(data.title !== undefined && { title: data.title }),
          ...(data.description !== undefined && { description: data.description || null }),
          ...(data.attributesSchema !== undefined && {
            attributesSchema: data.attributesSchema
              ? (data.attributesSchema as Prisma.InputJsonObject)
              : Prisma.DbNull,
          }),
          updatedByUserId: updatedByUserId || null,
        },
        select: defaultItemTypeSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.ItemType,
        entityId: updated.id,
        entityName: updated.title,
        action: AuditAction.ITEM_TYPE_UPDATED,
        before: existingState,
        after: buildItemTypeAuditAfter(updated),
      });

      return updated;
    });
  },

  async softDelete(id: string, existingState: Record<string, unknown>, deletedByUserId: string) {
    return prisma.$transaction(async (tx) => {
      const deleted = await tx.itemType.update({
        where: { id },
        data: {
          isDeleted: true,
          deletedAt: new Date(),
          deletedByUserId,
        },
        select: defaultItemTypeSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.ItemType,
        entityId: id,
        entityName: deleted.title,
        action: AuditAction.ITEM_TYPE_DELETED,
        before: existingState,
      });

      return deleted;
    });
  },

  async restore(id: string, existingState: Record<string, unknown>, updatedByUserId: string) {
    return prisma.$transaction(async (tx) => {
      const restored = await tx.itemType.update({
        where: { id },
        data: {
          isDeleted: false,
          deletedAt: null,
          deletedByUserId: null,
          updatedByUserId,
        },
        select: defaultItemTypeSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.ItemType,
        entityId: restored.id,
        entityName: restored.title,
        action: AuditAction.ITEM_TYPE_RESTORED,
        before: existingState,
        after: { ...buildItemTypeAuditAfter(restored), isDeleted: restored.isDeleted },
      });

      return restored;
    });
  },

  async findItemsByItemTypeId(itemTypeId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where: Prisma.ItemWhereInput = {
      itemTypeId,
      isDeleted: false,
    };

    const [total, data] = await Promise.all([
      prisma.item.count({ where }),
      prisma.item.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: "asc" },
        select: {
          id: true,
          identifier: true,
          gtin: true,
          name: true,
          description: true,
          unitOfMeasurement: true,
          unitSize: true,
          isActive: true,
          itemTypeId: true,
          manufacturer: { select: { id: true, name: true, tradeName: true } },
          supplier: { select: { id: true, name: true, tradeName: true } },
          createdAt: true,
          updatedAt: true,
        },
      }),
    ]);

    return { total, page, limit, totalPages: Math.ceil(total / limit), data };
  },
};
