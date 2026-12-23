import argon2 from "argon2";
import type { PrismaClient } from "../../src/generated/prisma/client";
import { UserRoleScopeMode } from "../../src/generated/prisma/enums";

export async function seedTestUser1(
  prisma: PrismaClient,
  facilities: { id: string; name: string }[],
  city?: { name: string; state: string | null }
) {
  console.log("Seeding test user 1...");

  const email = "teste1@local.com";
  const password = "123456789";
  const cpf = "11111111111";

  const mainWarehouse = facilities.find((f) => f.name === "Armazém Principal");
  const role = await prisma.role.findUnique({ where: { name: "ALMOXARIFADO_PRINCIPAL" } });

  if (!mainWarehouse) {
    throw new Error("Facility 'Armazém Principal' not found for test user 1");
  }
  if (!role) {
    throw new Error("Role 'ALMOXARIFADO_PRINCIPAL' not found for test user 1");
  }

  let user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    const passwordHash = await argon2.hash(password);
    user = await prisma.user.create({
      data: {
        fullName: "Usuário Teste Um",
        email,
        passwordHash,
        isActive: true,
        cpf,
        zipCode: "48000000",
        streetAddress: "Rua Teste",
        number: "1",
        neighborhood: "Centro",
        addressCity: city?.name ?? "Alagoinhas",
        state: city?.state ?? "Bahia - BA",
        birthDate: new Date("1990-01-01T00:00:00.000Z"),
      },
    });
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
        facilityId: mainWarehouse.id,
      },
    },
    update: {},
    create: {
      userRoleId: userRole.id,
      facilityId: mainWarehouse.id,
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

  console.log("Test user 1 seeded.");

  return { userId: user.id, email };
}
