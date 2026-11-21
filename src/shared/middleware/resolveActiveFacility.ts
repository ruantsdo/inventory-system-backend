import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { updateRequestContext } from "../context/request-context.store";
import { prisma } from "../db/prisma";
import { badRequest, forbidden } from "../errors/AppError";
import { checkIfSuperUser } from "../utils/verifiers";

const uuidSchema = z.string().uuid();

export async function resolveActiveFacility(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user;

    if (!user?.id) {
      return next(badRequest("Usuário não autenticado.", "Não autenticado"));
    }

    const facilityId = req.cookies?.active_facility_id as string | undefined;

    if (!facilityId) {
      return next(
        badRequest(
          "Selecione uma unidade ativa antes de prosseguir.",
          "Unidade ativa não informada"
        )
      );
    }

    const isSuperUser = await checkIfSuperUser(user.id);
    const isGlobalUser = isSuperUser || user.facilitiesNames.length === 0;

    if (isGlobalUser && facilityId === "ALL") {
      req.user = { ...user, activeFacilityId: facilityId };
      updateRequestContext({
        facilityId: undefined,
        facilityName: "Todas",
      });
      return next();
    }

    if (!uuidSchema.safeParse(facilityId).success) {
      return next(
        badRequest(
          "O identificador da unidade é inválido. Defina novamente antes de continuar.",
          "Unidade ativa inválida"
        )
      );
    }

    const facility = await prisma.facility.findFirst({
      where: {
        id: facilityId,
        isActive: true,
        isDeleted: false,
      },
      select: { id: true, name: true },
    });

    if (!facility) {
      return next(
        forbidden("A unidade informada não existe ou está inativa.", "Unidade ativa inválida")
      );
    }

    if (!isSuperUser) {
      if (!isGlobalUser) {
        const userFacility = await prisma.userRoleFacilityScope.findFirst({
          where: {
            facilityId,
            userRole: {
              userId: user.id,
              isActive: true,
            },
          },
          select: { facilityId: true },
        });

        if (!userFacility) {
          return next(
            forbidden(
              "Você não tem acesso à unidade informada ou ela está inativa.",
              "Acesso à unidade negado"
            )
          );
        }
      }
    }

    req.user = { ...user, activeFacilityId: facilityId, activeFacilityName: facility.name };
    updateRequestContext({
      facilityId,
      facilityName: facility.name,
    });

    next();
  } catch (error) {
    next(error);
  }
}
