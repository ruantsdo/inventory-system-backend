import type { NextFunction, Request, Response } from "express";
import { prisma } from "../db/prisma";
import { forbidden, unauthorized } from "../errors/AppError";
import { extractAction } from "../utils/extractors";

export async function userHasPermission(
  userId: string,
  activeFacilityId: string | undefined,
  requiredPermission: string | string[]
): Promise<boolean> {
  const isPrivilegedAdmin = await prisma.user.findFirst({
    where: {
      id: userId,
      isActive: true,
      roles: {
        some: {
          isActive: true,
          role: {
            governanceLevel: { in: ["ROOT", "SUPER_ADMIN"] },
          },
        },
      },
    },
    select: { id: true },
  });

  if (isPrivilegedAdmin) return true;

  const permissions = Array.isArray(requiredPermission)
    ? requiredPermission
    : [requiredPermission];

  const hasPermission = await prisma.userRole.findFirst({
    where: {
      userId,
      isActive: true,
      permissions: {
        some: {
          permission: {
            name: { in: permissions },
          },
        },
      },
      OR: [
        { scopeMode: "GLOBAL" },
        ...(activeFacilityId
          ? [
              {
                scopeMode: "FACILITY_SET" as const,
                facilities: {
                  some: { facilityId: activeFacilityId },
                },
              },
            ]
          : []),
      ],
    },
    select: { id: true },
  });

  return Boolean(hasPermission);
}

export function authorize(requiredPermission: string | string[]) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = req.user;

      if (!user || !user.id) {
        return next(unauthorized("Sessão inválida ou usuário não autenticado.", "Não autenticado"));
      }

      const primaryPermission = Array.isArray(requiredPermission)
        ? requiredPermission[0]
        : requiredPermission;
      if (primaryPermission) {
        req.actionContext = extractAction(primaryPermission);
      }

      const hasPermission = await userHasPermission(
        user.id,
        user.activeFacilityId,
        requiredPermission
      );

      if (!hasPermission) {
        return next(
          forbidden(
            "Você não possui permissão para realizar esta ação na unidade ativa atual.",
            "Acesso negado"
          )
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
