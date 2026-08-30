import { AuditEntity, Prisma } from "../../generated/prisma/client";
import { AuditAction, auditService } from "../../shared/audit";
import { prisma } from "../../shared/db/prisma";
import type {
  CreateManufacturerInput,
  DeepSearchManufacturerInput,
  QueryManufacturerInput,
  UpdateManufacturerInput,
} from "./manufacturers.schema";

export const manufacturerRepository = {
  async findMany(query: QueryManufacturerInput) {
    const {
      page = 1,
      limit = 1000,
      search,
      cityId,
      country,
      isActive,
      sortBy = "name",
      sortOrder = "asc",
    } = query;
    const skip = (page - 1) * limit;

    const digitsOnly = search ? search.replace(/\D/g, "") : "";
    const searchConditions: Prisma.ManufacturerWhereInput[] = [];

    if (search) {
      searchConditions.push({ name: { contains: search, mode: "insensitive" } });
      searchConditions.push({ tradeName: { contains: search, mode: "insensitive" } });
      searchConditions.push({ cnpj: { contains: search } });
      if (digitsOnly && digitsOnly !== search) {
        searchConditions.push({ cnpj: { contains: digitsOnly } });
      }
    }

    const where: Prisma.ManufacturerWhereInput = {
      isDeleted: false,
      ...(cityId && { cityId }),
      ...(country && { country }),
      ...(typeof isActive === "boolean" && { isActive }),
      ...(searchConditions.length > 0 && { OR: searchConditions }),
    };

    const orderBy: Prisma.ManufacturerOrderByWithRelationInput = {
      [sortBy]: sortOrder,
    };

    const [total, data] = await Promise.all([
      prisma.manufacturer.count({ where }),
      prisma.manufacturer.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: {
          id: true,
          name: true,
          tradeName: true,
          cnpj: true,
          stateRegistration: true,
          country: true,
          website: true,
          regulatoryCode: true,
          contact: true,
          address: true,
          cityId: true,
          isActive: true,
          createdByUserId: true,
          updatedByUserId: true,
          createdAt: true,
          updatedAt: true,
          city: {
            select: { id: true, name: true, state: true },
          },
          _count: {
            select: { items: true, batches: true },
          },
        },
      }),
    ]);

    return { total, page, limit, totalPages: Math.ceil(total / limit), data };
  },

  async deepSearch(query: DeepSearchManufacturerInput) {
    const {
      page = 1,
      limit = 1000,
      query: searchTerm,
      name,
      cnpj,
      cityId,
      country,
      isActive,
      sortBy = "name",
      sortOrder = "asc",
    } = query;

    const skip = (page - 1) * limit;
    const andConditions: Prisma.ManufacturerWhereInput[] = [{ isDeleted: false }];

    if (name) {
      andConditions.push({
        OR: [
          { name: { contains: name, mode: "insensitive" } },
          { tradeName: { contains: name, mode: "insensitive" } },
        ],
      });
    }

    if (cnpj) {
      const cleanCnpj = cnpj.replace(/\D/g, "");
      andConditions.push({
        OR: [
          { cnpj: { contains: cnpj } },
          ...(cleanCnpj ? [{ cnpj: { contains: cleanCnpj } }] : []),
        ],
      });
    }

    if (cityId) {
      andConditions.push({ cityId });
    }

    if (country) {
      andConditions.push({ country: { contains: country, mode: "insensitive" } });
    }

    if (typeof isActive === "boolean") {
      andConditions.push({ isActive });
    }

    if (searchTerm) {
      const digits = searchTerm.replace(/\D/g, "");
      andConditions.push({
        OR: [
          { name: { contains: searchTerm, mode: "insensitive" } },
          { tradeName: { contains: searchTerm, mode: "insensitive" } },
          { cnpj: { contains: searchTerm } },
          ...(digits ? [{ cnpj: { contains: digits } }] : []),
          { stateRegistration: { contains: searchTerm, mode: "insensitive" } },
          { regulatoryCode: { contains: searchTerm, mode: "insensitive" } },
          {
            city: {
              name: { contains: searchTerm, mode: "insensitive" },
            },
          },
        ],
      });
    }

    const where: Prisma.ManufacturerWhereInput = {
      AND: andConditions,
    };

    const orderBy: Prisma.ManufacturerOrderByWithRelationInput = {
      [sortBy]: sortOrder,
    };

    const [total, data] = await Promise.all([
      prisma.manufacturer.count({ where }),
      prisma.manufacturer.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: {
          id: true,
          name: true,
          tradeName: true,
          cnpj: true,
          stateRegistration: true,
          country: true,
          website: true,
          regulatoryCode: true,
          contact: true,
          address: true,
          cityId: true,
          isActive: true,
          createdByUserId: true,
          updatedByUserId: true,
          createdAt: true,
          updatedAt: true,
          city: {
            select: { id: true, name: true, state: true },
          },
          _count: {
            select: { items: true, batches: true },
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
          tradeName: data.tradeName || null,
          cnpj: data.cnpj || null,
          stateRegistration: data.stateRegistration || null,
          country: data.country || "BR",
          website: data.website || null,
          regulatoryCode: data.regulatoryCode || null,
          contact: data.contact ? (data.contact as Prisma.InputJsonObject) : Prisma.DbNull,
          address: data.address ? (data.address as Prisma.InputJsonObject) : Prisma.DbNull,
          cityId: data.cityId || null,
          isActive: data.isActive !== undefined ? data.isActive : true,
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
          tradeName: created.tradeName,
          cnpj: created.cnpj,
          stateRegistration: created.stateRegistration,
          country: created.country,
          website: created.website,
          regulatoryCode: created.regulatoryCode,
          cityId: created.cityId,
          isActive: created.isActive,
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
          ...(data.tradeName !== undefined && { tradeName: data.tradeName || null }),
          ...(data.cnpj !== undefined && { cnpj: data.cnpj || null }),
          ...(data.stateRegistration !== undefined && {
            stateRegistration: data.stateRegistration || null,
          }),
          ...(data.country !== undefined && { country: data.country }),
          ...(data.website !== undefined && { website: data.website || null }),
          ...(data.regulatoryCode !== undefined && { regulatoryCode: data.regulatoryCode || null }),
          ...(data.contact !== undefined && {
            contact: data.contact ? (data.contact as Prisma.InputJsonObject) : Prisma.DbNull,
          }),
          ...(data.address !== undefined && {
            address: data.address ? (data.address as Prisma.InputJsonObject) : Prisma.DbNull,
          }),
          ...(data.cityId !== undefined && { cityId: data.cityId || null }),
          ...(data.isActive !== undefined && { isActive: data.isActive }),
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
          tradeName: updated.tradeName,
          cnpj: updated.cnpj,
          stateRegistration: updated.stateRegistration,
          country: updated.country,
          website: updated.website,
          regulatoryCode: updated.regulatoryCode,
          cityId: updated.cityId,
          isActive: updated.isActive,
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
