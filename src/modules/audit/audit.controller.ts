import { AuditCategory, AuditSeverity } from "@/generated/prisma/enums";
import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AuditService } from "./audit.service";

const auditQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  action: z.string().optional(),
  category: z.nativeEnum(AuditCategory).optional(),
  severity: z.nativeEnum(AuditSeverity).optional(),
});

const auditDetailQuerySchema = z.object({
  id: z.string().uuid(),
});

export async function getAuditsController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const query = auditQuerySchema.parse(req.query);
    const auditEvents = await AuditService.getAudits(query);
    res.status(200).json({ status: "ok", auditEvents });
  } catch (error) {
    next(error);
  }
}

export async function getFirstOneThousandController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  return getAuditsController(req, res, next);
}

export async function getByActionController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  return getAuditsController(req, res, next);
}

export async function getByCategoryController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  return getAuditsController(req, res, next);
}

export async function getBySeverityController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  return getAuditsController(req, res, next);
}

export async function getDetailAuditEventController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = auditDetailQuerySchema.parse(req.query);
    const auditEvent = await AuditService.getDetailAuditEvent(id);
    res.status(200).json({ status: "ok", auditEvent });
  } catch (error) {
    next(error);
  }
}
