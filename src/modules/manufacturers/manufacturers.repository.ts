import { AuditEntity, Prisma } from "../../generated/prisma/client";
import { AuditAction, auditService } from "../../shared/audit";
import { prisma } from "../../shared/db/prisma";
import type {
  CreateManufacturerInput,
  QueryManufacturerInput,
  UpdateManufacturerInput,
} from "./manufacturers.schema";

export const manufacturerRepository = {
  async findMany(query: QueryManufacturerInput) {
    const { page, limit, search, cityId } = query;
    const skip = (page - 1) * limit;

    const digitsOnly = search ? search.replace(/\D/g, "") : "";
    const searchConditions: Prisma.ManufacturerWhereInput[] = [];

    if (search) {
      searchConditions.push({ name: { contains: search, mode: "insensitive" } });
      searchConditions.push({ cnpj: { contains: search } });
      if (digitsOnly && digitsOnly !== search) {
        searchConditions.push({ cnpj: { contains: digitsOnly } });
      }
    }

    const where: Prisma.ManufacturerWhereInput = {
      isDeleted: false,
      ...(cityId && { cityId }),
      ...(searchConditions.length > 0 && { OR: searchConditions }),
    };
    const [total, data] = await Promise.all([
      prisma.manufacturer.count({ where }),
      prisma.manufacturer.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: "asc" },
        include: {
          city: {
            select: { id: true, name: true, state: true },
          },
        },
      }),
    ]);

    return { total, page, limit, totalPages: Math.ceil(total / limit), data };
  },

  async findById(id: string) {
    return prisma.manufacturer.findFirst({
      where: { id, isDeleted: false },
      include: {
        city: { select: { id: true, name: true, state: true } },
        _count: { select: { items: true, batches: true } },
      },
    });
  },

  async findByCnpj(cnpj: string) {
    return prisma.manufacturer.findFirst({
      where: { cnpj, isDeleted: false },
    });
  },

  async create(data: CreateManufacturerInput, createdByUserId?: string) {
    return prisma.$transaction(async (tx) => {
      const created = await tx.manufacturer.create({
        data: {
          name: data.name,
          cnpj: data.cnpj || null,
          contact: data.contact ? (data.contact as Prisma.InputJsonObject) : Prisma.DbNull,
          cityId: data.cityId || null,
          createdByUserId: createdByUserId || null,
        },
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Manufacturer,
        entityId: created.id,
        entityName: created.name,
        action: AuditAction.MANUFACTURER_CREATED,
        after: {
          name: created.name,
          cnpj: created.cnpj,
          cityId: created.cityId,
        },
      });

      return created;
    });
  },

  async update(
    id: string,
    data: UpdateManufacturerInput,
    existingState: Record<string, unknown>,
    updatedByUserId?: string
  ) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.manufacturer.update({
        where: { id },
        data: {
          ...(data.name !== undefined && { name: data.name }),
          ...(data.cnpj !== undefined && { cnpj: data.cnpj || null }),
          ...(data.contact !== undefined && {
            contact: data.contact ? (data.contact as Prisma.InputJsonObject) : Prisma.DbNull,
          }),
          ...(data.cityId !== undefined && { cityId: data.cityId || null }),
          updatedByUserId: updatedByUserId || null,
        },
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Manufacturer,
        entityId: updated.id,
        entityName: updated.name,
        action: AuditAction.MANUFACTURER_UPDATED,
        before: existingState,
        after: {
          name: updated.name,
          cnpj: updated.cnpj,
          cityId: updated.cityId,
        },
      });

      return updated;
    });
  },

  async softDelete(id: string, existingState: Record<string, unknown>, deletedByUserId: string) {
    return prisma.$transaction(async (tx) => {
      const deleted = await tx.manufacturer.update({
        where: { id },
        data: {
          isDeleted: true,
          deletedAt: new Date(),
          deletedByUserId,
        },
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Manufacturer,
        entityId: id,
        entityName: deleted.name,
        action: AuditAction.MANUFACTURER_DELETED,
        before: existingState,
      });

      return deleted;
    });
  },

  async findItemsByManufacturerId(manufacturerId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where = {
      manufacturerId,
      isDeleted: false,
    };

    const [total, data] = await Promise.all([
      prisma.item.count({ where }),
      prisma.item.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: "asc" },
        include: {
          itemType: { select: { id: true, slug: true, title: true } },
        },
      }),
    ]);

    return { total, page, limit, totalPages: Math.ceil(total / limit), data };
  },
};
