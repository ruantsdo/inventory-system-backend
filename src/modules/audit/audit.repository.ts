import type { AuditCategory, AuditSeverity } from "@/generated/prisma/enums";
import { prisma } from "../../shared/db/prisma";

const defaultSelect = {
  id: true,
  origin: true,
  createdAt: true,
  action: true,
  category: true,
  severity: true,
  performedByUserName: true,
  facilityName: true,
};

const detailSelect = {
  ...defaultSelect,
  schemaVersion: true,

  entity: true,
  entityId: true,
  entityName: true,

  performedByUserId: true,
  performedByUserEmail: true,
  performedByRole: true,

  facilityId: true,

  ip: true,
  userAgent: true,

  before: true,
  after: true,
};

const defaultPageSize = 50;
const paginationConfig = (page: number) => {
  const safePage = Math.max(1, page || 1);
  return {
    skip: (safePage - 1) * defaultPageSize,
    take: defaultPageSize,
  };
};

const defaultOrderBy = {
  createdAt: "desc" as const,
};

export interface AuditFindManyQuery {
  page: number;
  action?: string | undefined;
  category?: AuditCategory | undefined;
  severity?: AuditSeverity | undefined;
}

export const AuditRepository = {
  async findMany(query: AuditFindManyQuery) {
    const where: {
      action?: string;
      category?: AuditCategory;
      severity?: AuditSeverity;
    } = {};

    if (query.action) where.action = query.action;
    if (query.category) where.category = query.category;
    if (query.severity) where.severity = query.severity;

    return prisma.auditEvent.findMany({
      ...paginationConfig(query.page),
      where,
      select: defaultSelect,
      orderBy: defaultOrderBy,
    });
  },

  async findFirstOneThousand(page: number) {
    return this.findMany({ page });
  },

  async getByAction(action: string, page: number) {
    return this.findMany({ page, action });
  },

  async getByCategory(category: AuditCategory, page: number) {
    return this.findMany({ page, category });
  },

  async getBySeverity(severity: AuditSeverity, page: number) {
    return this.findMany({ page, severity });
  },

  async detailAuditEvent(id: string) {
    return prisma.auditEvent.findUnique({
      where: {
        id,
      },
      select: detailSelect,
    });
  },
};
