import { AuditEntity, type Prisma } from "../../generated/prisma/client";
import { AuditAction, auditService } from "../../shared/audit";
import { prisma } from "../../shared/db/prisma";
import type {
  CreateLocationInput,
  DeepSearchLocationInput,
  QueryLocationInput,
  UpdateLocationInput,
} from "./locations.schema";

const defaultLocationSelect = {
  id: true,
  facilityId: true,
  code: true,
  name: true,
  description: true,
  isActive: true,
  isDeleted: true,
  deletedAt: true,
  deletedByUserId: true,
  createdAt: true,
  updatedAt: true,
  facility: {
    select: { id: true, name: true },
  },
  _count: {
    select: { inventory: true, movements: true, itemRequests: true },
  },
} as const;

function buildLocationAuditAfter(record: {
  facilityId: string;
  code: string;
  name: string | null;
  description: string | null;
  isActive: boolean;
}) {
  return {
    facilityId: record.facilityId,
    code: record.code,
    name: record.name,
    description: record.description,
    isActive: record.isActive,
  };
}

export const locationRepository = {
  async findMany(query: QueryLocationInput) {
    const {
      page = 1,
      limit = 20,
      search,
      facilityId,
      isActive,
      includeDeleted = false,
      sortBy = "code",
      sortOrder = "asc",
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.LocationWhereInput = {
      ...(!includeDeleted && { isDeleted: false }),
      ...(facilityId && { facilityId }),
      ...(typeof isActive === "boolean" && { isActive }),
      ...(search && {
        OR: [
          { code: { contains: search, mode: "insensitive" } },
          { name: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
        ],
      }),
    };

    const orderBy: Prisma.LocationOrderByWithRelationInput = {
      [sortBy]: sortOrder,
    };

    const [total, data] = await Promise.all([
      prisma.location.count({ where }),
      prisma.location.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: defaultLocationSelect,
      }),
    ]);

    return { total, page, limit, totalPages: Math.ceil(total / limit), data };
  },

  async deepSearch(query: DeepSearchLocationInput) {
    const {
      page = 1,
      limit = 20,
      query: searchTerm,
      code,
      name,
      facilityId,
      isActive,
      includeDeleted = false,
      sortBy = "code",
      sortOrder = "asc",
    } = query;

    const skip = (page - 1) * limit;
    const andConditions: Prisma.LocationWhereInput[] = includeDeleted ? [] : [{ isDeleted: false }];

    if (facilityId) {
      andConditions.push({ facilityId });
    }

    if (code) {
      andConditions.push({ code: { contains: code, mode: "insensitive" } });
    }

    if (name) {
      andConditions.push({ name: { contains: name, mode: "insensitive" } });
    }

    if (typeof isActive === "boolean") {
      andConditions.push({ isActive });
    }

    if (searchTerm) {
      andConditions.push({
        OR: [
          { code: { contains: searchTerm, mode: "insensitive" } },
          { name: { contains: searchTerm, mode: "insensitive" } },
          { description: { contains: searchTerm, mode: "insensitive" } },
          { facility: { name: { contains: searchTerm, mode: "insensitive" } } },
        ],
      });
    }

    const where: Prisma.LocationWhereInput = { AND: andConditions };
    const orderBy: Prisma.LocationOrderByWithRelationInput = { [sortBy]: sortOrder };

    const [total, data] = await Promise.all([
      prisma.location.count({ where }),
      prisma.location.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        select: defaultLocationSelect,
      }),
    ]);

    return { total, page, limit, totalPages: Math.ceil(total / limit), data };
  },

  async findById(id: string, includeDeleted = false) {
    return prisma.location.findFirst({
      where: includeDeleted ? { id } : { id, isDeleted: false },
      select: defaultLocationSelect,
    });
  },

  async findByFacilityAndCode(facilityId: string, code: string) {
    return prisma.location.findFirst({
      where: { facilityId, code },
      select: { id: true, code: true, isDeleted: true },
    });
  },

  async facilityExists(facilityId: string) {
    const facility = await prisma.facility.findFirst({
      where: { id: facilityId, isActive: true, isDeleted: false },
      select: { id: true },
    });
    return Boolean(facility);
  },

  async create(data: Omit<CreateLocationInput, "facilityId"> & { facilityId: string }) {
    return prisma.$transaction(async (tx) => {
      const created = await tx.location.create({
        data: {
          facilityId: data.facilityId,
          code: data.code,
          name: data.name || null,
          description: data.description || null,
          isActive: data.isActive !== undefined ? data.isActive : true,
        },
        select: defaultLocationSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Location,
        entityId: created.id,
        entityName: created.name ?? created.code,
        action: AuditAction.LOCATION_CREATED,
        after: buildLocationAuditAfter(created),
      });

      return created;
    });
  },

  async update(id: string, data: UpdateLocationInput, existingState: Record<string, unknown>) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.location.update({
        where: { id },
        data: {
          ...(data.code !== undefined && { code: data.code }),
          ...(data.name !== undefined && { name: data.name || null }),
          ...(data.description !== undefined && { description: data.description || null }),
          ...(data.isActive !== undefined && { isActive: data.isActive }),
        },
        select: defaultLocationSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Location,
        entityId: updated.id,
        entityName: updated.name ?? updated.code,
        action: AuditAction.LOCATION_UPDATED,
        before: existingState,
        after: buildLocationAuditAfter(updated),
      });

      return updated;
    });
  },

  async softDelete(id: string, existingState: Record<string, unknown>, deletedByUserId: string) {
    return prisma.$transaction(async (tx) => {
      const deleted = await tx.location.update({
        where: { id },
        data: {
          isDeleted: true,
          isActive: false,
          deletedAt: new Date(),
          deletedByUserId,
        },
        select: defaultLocationSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Location,
        entityId: id,
        entityName: deleted.name ?? deleted.code,
        action: AuditAction.LOCATION_DELETED,
        before: existingState,
      });

      return deleted;
    });
  },

  async restore(id: string, existingState: Record<string, unknown>) {
    return prisma.$transaction(async (tx) => {
      const restored = await tx.location.update({
        where: { id },
        data: {
          isDeleted: false,
          isActive: true,
          deletedAt: null,
          deletedByUserId: null,
        },
        select: defaultLocationSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Location,
        entityId: restored.id,
        entityName: restored.name ?? restored.code,
        action: AuditAction.LOCATION_RESTORED,
        before: existingState,
        after: { ...buildLocationAuditAfter(restored), isDeleted: restored.isDeleted },
      });

      return restored;
    });
  },

  async setActiveStatus(id: string, isActive: boolean, existingState: Record<string, unknown>) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.location.update({
        where: { id },
        data: { isActive },
        select: defaultLocationSelect,
      });

      await auditService.record({
        tx,
        entity: AuditEntity.Location,
        entityId: updated.id,
        entityName: updated.name ?? updated.code,
        action: isActive ? AuditAction.LOCATION_ACTIVATED : AuditAction.LOCATION_DEACTIVATED,
        before: existingState,
        after: buildLocationAuditAfter(updated),
      });

      return updated;
    });
  },
};
