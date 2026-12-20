import type { PrismaClient } from "../../../src/generated/prisma/client";
import { PermissionScopeMode } from "../../../src/generated/prisma/enums";
import type { PermissionSeed } from "./permissions.type";

const locationsPermissions: PermissionSeed[] = [
  {
    name: "locations.view",
    displayName: "Visualizar localizações",
    description: "Permite consultar localizações físicas das unidades.",
    scopeMode: PermissionScopeMode.FACILITY,
  },
  {
    name: "locations.create",
    displayName: "Criar localizações",
    description: "Permite cadastrar novas localizações físicas em uma unidade.",
    scopeMode: PermissionScopeMode.FACILITY,
  },
  {
    name: "locations.update",
    displayName: "Editar localizações",
    description: "Permite alterar dados de localizações existentes.",
    scopeMode: PermissionScopeMode.FACILITY,
  },
  {
    name: "locations.delete",
    displayName: "Excluir localizações",
    description: "Permite marcar localizações como excluídas.",
    scopeMode: PermissionScopeMode.FACILITY,
  },
  {
    name: "locations.restore",
    displayName: "Restaurar localizações",
    description: "Permite reativar localizações removidas.",
    scopeMode: PermissionScopeMode.FACILITY,
  },
  {
    name: "locations.activate",
    displayName: "Ativar localizações",
    description: "Permite ativar localizações inativas.",
    scopeMode: PermissionScopeMode.FACILITY,
  },
  {
    name: "locations.deactivate",
    displayName: "Desativar localizações",
    description: "Permite desativar localizações ativas.",
    scopeMode: PermissionScopeMode.FACILITY,
  },
];

export async function seedLocationsPermissions(prisma: PrismaClient) {
  for (const permission of locationsPermissions) {
    await prisma.permission.upsert({
      where: { name: permission.name },
      update: {
        displayName: permission.displayName,
        description: permission.description,
        scopeMode: permission.scopeMode,
      },
      create: permission,
    });
  }

  console.log(`Locations permissions seeded: ${locationsPermissions.length}`);
}
