import { prisma } from "@/shared/db/prisma";
import { parseIsoDateOnlyOrThrow } from "@/shared/utils/date";

export const AuthRepository = {
  findUserByCPF(cpf: string) {
    return prisma.user.findUnique({
      where: { cpf, isDeleted: false },
      include: {
        roles: {
          include: {
            facilities: {
              include: { facility: true },
            },
            role: true,
            permissions: {
              include: { permission: true },
            },
          },
        },
      },
    });
  },

  findUserById(id: string) {
    return prisma.user.findUnique({
      where: { id, isDeleted: false },
      include: {
        roles: {
          include: {
            facilities: {
              include: { facility: true },
            },
            role: true,
            permissions: {
              include: { permission: true },
            },
          },
        },
      },
    });
  },

  checkUserForResetPasswordFirstStep(cpf: string, email: string, birthDate: string) {
    const parsedBirthDate = parseIsoDateOnlyOrThrow(birthDate);

    return prisma.user.findUnique({
      where: { cpf, email, birthDate: parsedBirthDate, isDeleted: false },
    });
  },

  resetPassword(userId: string, password: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { passwordHash: password },
    });
  },
};
