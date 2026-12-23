import argon2 from "argon2";
import type { PrismaClient } from "../../src/generated/prisma/client";
import { UserRoleScopeMode } from "../../src/generated/prisma/enums";

export async function seedTestUser2(
  prisma: PrismaClient,
  facilities: { id: string; name: string }[],
  city?: { name: string; state: string | null }
) {
  console.log("Seeding test user 2...");

  const email = "teste2@local.com";
  const password = "123456789";
  const cpf = "22222222222";

  const mainWarehouse = facilities.find((f) => f.name === "Armazém Principal");
  const healthUnit = facilities.find((f) => f.name === "Unidade de Saúde Central");

  if (!mainWarehouse || !healthUnit) {
    throw new Error("Required facilities not found for test user 2");
  }

  const assignments = [
    { roleName: "FACILITY_MANAGER", facilityId: mainWarehouse.id },
    { roleName: "QUALITY_ANALYST", facilityId: healthUnit.id },
  ];

  let user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    const passwordHash = await argon2.hash(password);
    user = await prisma.user.create({
      data: {
        fullName: "Usuário Teste Dois",
        email,
        passwordHash,
        isActive: true,
        cpf,
        zipCode: "48000000",
        streetAddress: "Rua Teste",
        number: "2",
        neighborhood: "Centro",
        addressCity: city?.name ?? "Alagoinhas",
        state: city?.state ?? "Bahia - BA",
        birthDate: new Date("1991-02-02T00:00:00.000Z"),
      },
    });
  }

  for (const assignment of assignments) {
    const role = await prisma.role.findUnique({ where: { name: assignment.roleName } });
    if (!role) {
      throw new Error(`Role '${assignment.roleName}' not found for test user 2`);
    }

    const userRole = await prisma.userRole.upsert({
      where: {
        userId_roleId_scopeMode: {
          userId: user.id,
          roleId: role.id,
          scopeMode: UserRoleScopeMode.FACILITY_SET,
        },
      },
      update: { isActive: true },
      create: {
        userId: user.id,
        roleId: role.id,
        scopeMode: UserRoleScopeMode.FACILITY_SET,
      },
    });

    await prisma.userRoleFacilityScope.upsert({
      where: {
        userRoleId_facilityId: {
          userRoleId: userRole.id,
          facilityId: assignment.facilityId,
        },
      },
      update: {},
      create: {
        userRoleId: userRole.id,
        facilityId: assignment.facilityId,
      },
    });

    const rolePermissions = await prisma.rolePermission.findMany({
      where: { roleId: role.id },
    });

    for (const rp of rolePermissions) {
      await prisma.userRolePermission.upsert({
        where: {
          userRoleId_permissionId: {
            userRoleId: userRole.id,
            permissionId: rp.permissionId,
          },
        },
        update: {},
        create: {
          userRoleId: userRole.id,
          permissionId: rp.permissionId,
        },
      });
    }
  }

  console.log("Test user 2 seeded.");

  return { userId: user.id, email };
}
