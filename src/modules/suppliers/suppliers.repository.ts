import { AuditEntity, Prisma } from "../../generated/prisma/client";
import { AuditAction, auditService } from "../../shared/audit";
import { prisma } from "../../shared/db/prisma";
import type {
  CreateSupplierInput,
  DeepSearchSupplierInput,
  QuerySupplierInput,
  UpdateSupplierInput,
} from "./suppliers.schema";

const defaultSupplierSelect = {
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
  defaultLeadTimeDays: true,
  minOrderValue: true,
  paymentTerms: true,
  notes: true,
  isActive: true,
  isDeleted: true,
  deletedAt: true,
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
} as const;

function buildSupplierAuditAfter(record: {
  name: string;
  tradeName: string | null;
  cnpj: string | null;
  stateRegistration: string | null;
  country: string;
  website: string | null;
  regulatoryCode: string | null;
  cityId: string | null;
  defaultLeadTimeDays: number | null;
  minOrderValue: Prisma.Decimal | null;
  paymentTerms: string | null;
  isActive: boolean;
}) {
  return {
    name: record.name,
    tradeName: record.tradeName,
    cnpj: record.cnpj,
    stateRegistration: record.stateRegistration,
    country: record.country,
    website: record.website,
    regulatoryCode: record.regulatoryCode,
    cityId: record.cityId,
    defaultLeadTimeDays: record.defaultLeadTimeDays,
    minOrderValue: record.minOrderValue?.toString(),
    paymentTerms: record.paymentTerms,
    isActive: record.isActive,
  };
}

export const supplierRepository = {
  async findMany(query: QuerySupplierInput) {
    const {
      page = 1,
      limit = 20,
      search,
      cityId,
      country,
      isActive,
      includeDeleted = false,
      sortBy = "name",
      sortOrder = "asc",
    } = query;
    const skip = (page - 1) * limit;

    const digitsOnly = search ? search.replace(/\D/g, "") : "";
    const searchConditions: Prisma.SupplierWhereInput[] = [];

    if (search) {
      searchConditions.push({ name: { contains: search, mode: "insensitive" } });
      searchConditions.push({ tradeName: { contains: search, mode: "insensitive" } });
      searchConditions.push({ cnpj: { contains: search } });
      if (digitsOnly && digitsOnly !== search) {
        searchConditions.push({ cnpj: { contains: digitsOnly } });
      }
    }

    const where: Prisma.SupplierWhereInput = {
      ...(!includeDeleted && { isDeleted: false }),
      ...(cityId && { cityId }),
      ...(country && { country }),
      ...(typeof isActive === "boolean" && { isActive }),
      ...(searchConditions.length > 0 && { OR: searchConditions }),
    };

    const orderBy: Prisma.SupplierOrderByWithRelationInput = {
      [sortBy]: sortOrder,
    };

    const [total, data] = await Promise.all([
      prisma.supplier.count({ where }),
      prisma.supplier.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: defaultSupplierSelect,
      }),
    ]);

    return { total, page, limit, totalPages: Math.ceil(total / limit), data };
  },

  async deepSearch(query: DeepSearchSupplierInput) {
    const {
      page = 1,
      limit = 20,
      query: searchTerm,
      name,
      cnpj,
      cityId,
      country,
      isActive,
      includeDeleted = false,
      sortBy = "name",
      sortOrder = "asc",
    } = query;

    const skip = (page - 1) * limit;
    const andConditions: Prisma.SupplierWhereInput[] = includeDeleted
      ? []
      : [{ isDeleted: false }];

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
          { notes: { contains: searchTerm, mode: "insensitive" } },
          { paymentTerms: { contains: searchTerm, mode: "insensitive" } },
          {
            city: {
              name: { contains: searchTerm, mode: "insensitive" },
            },
          },
        ],
      });
    }

    const where: Prisma.SupplierWhereInput = {
      AND: andConditions,
    };

    const orderBy: Prisma.SupplierOrderByWithRelationInput = {
      [sortBy]: sortOrder,
    };

    const [total, data] = await Promise.all([
      prisma.supplier.count({ where }),
      prisma.supplier.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: defaultSupplierSelect,
      }),
    ]);

    return { total, page, limit, totalPages: Math.ceil(total / limit), data };
  },

  async findById(id: string, includeDeleted = false) {
    return prisma.supplier.findFirst({
      where: includeDeleted ? { id } : { id, isDeleted: false },
      include: {
        city: { select: { id: true, name: true, state: true } },
        _count: { select: { items: true, batches: true } },
      },
    });
  },

  async cityExists(cityId: string) {
    const city = await prisma.city.findFirst({
      where: { id: cityId, isDeleted: false },
      select: { id: true },
    });
    return Boolean(city);
  },

  async findByCnpj(cnpj: string) {
    return prisma.supplier.findFirst({
      where: { cnpj, isDeleted: false },
    });
  },

  async create(data: CreateSupplierInput, createdByUserId?: string) {
    return prisma.$transaction(async (tx) => {
      const created = await tx.supplier.create({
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
          defaultLeadTimeDays:
            data.defaultLeadTimeDays !== undefined ? data.defaultLeadTimeDays : null,
          minOrderValue:
            data.minOrderValue !== undefined && data.minOrderValue !== null
              ? new Prisma.Decimal(data.minOrderValue)
              : null,
          paymentTerms: data.paymentTerms || null,
          notes: data.notes || null,
          isActive: data.isActive !== undefined ? data.isActive : true,
          createdByUserId: createdByUserId || null,
        },
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Supplier,
        entityId: created.id,
        entityName: created.name,
        action: AuditAction.SUPPLIER_CREATED,
        after: buildSupplierAuditAfter(created),
      });

      return created;
    });
  },

  async update(
    id: string,
    data: UpdateSupplierInput,
    existingState: Record<string, unknown>,
    updatedByUserId?: string
  ) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.supplier.update({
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
          ...(data.defaultLeadTimeDays !== undefined && {
            defaultLeadTimeDays:
              data.defaultLeadTimeDays !== null ? data.defaultLeadTimeDays : null,
          }),
          ...(data.minOrderValue !== undefined && {
            minOrderValue:
              data.minOrderValue !== null ? new Prisma.Decimal(data.minOrderValue) : null,
          }),
          ...(data.paymentTerms !== undefined && { paymentTerms: data.paymentTerms || null }),
          ...(data.notes !== undefined && { notes: data.notes || null }),
          ...(data.isActive !== undefined && { isActive: data.isActive }),
          updatedByUserId: updatedByUserId || null,
        },
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Supplier,
        entityId: updated.id,
        entityName: updated.name,
        action: AuditAction.SUPPLIER_UPDATED,
        before: existingState,
        after: buildSupplierAuditAfter(updated),
      });

      return updated;
    });
  },

  async softDelete(id: string, existingState: Record<string, unknown>, deletedByUserId: string) {
    return prisma.$transaction(async (tx) => {
      const deleted = await tx.supplier.update({
        where: { id },
        data: {
          isDeleted: true,
          isActive: false,
          deletedAt: new Date(),
          deletedByUserId,
        },
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Supplier,
        entityId: id,
        entityName: deleted.name,
        action: AuditAction.SUPPLIER_DELETED,
        before: existingState,
      });

      return deleted;
    });
  },

  async restore(id: string, existingState: Record<string, unknown>, updatedByUserId: string) {
    return prisma.$transaction(async (tx) => {
      const restored = await tx.supplier.update({
        where: { id },
        data: {
          isDeleted: false,
          isActive: true,
          deletedAt: null,
          deletedByUserId: null,
          updatedByUserId,
        },
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Supplier,
        entityId: restored.id,
        entityName: restored.name,
        action: AuditAction.SUPPLIER_RESTORED,
        before: existingState,
        after: { ...buildSupplierAuditAfter(restored), isDeleted: restored.isDeleted },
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
      const updated = await tx.supplier.update({
        where: { id },
        data: {
          isActive,
          updatedByUserId,
        },
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Supplier,
        entityId: updated.id,
        entityName: updated.name,
        action: isActive ? AuditAction.SUPPLIER_ACTIVATED : AuditAction.SUPPLIER_DEACTIVATED,
        before: existingState,
        after: buildSupplierAuditAfter(updated),
      });

      return updated;
    });
  },

  async findItemsBySupplierId(supplierId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const where = {
      supplierId,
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
          manufacturer: { select: { id: true, name: true, tradeName: true } },
        },
      }),
    ]);

    return { total, page, limit, totalPages: Math.ceil(total / limit), data };
  },
};
