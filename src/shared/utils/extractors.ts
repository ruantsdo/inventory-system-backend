import type { AuthRepository } from "@/modules/auth/auth.repository";
import { prisma } from "@/shared/db/prisma";
import type {
  ActiveContextOutput,
  AuthSessionOutput,
  EffectivePermissionOutput,
  RoleOutput,
  SessionFacilityOutput,
} from "@/shared/types/user/user.output";

type UserWithRoles = NonNullable<Awaited<ReturnType<typeof AuthRepository.findUserByCPF>>>;
export type ActionContext = {
  resource: string;
  action: string;
  scope?: string | undefined;
};

export const VALID_ACTIONS = [
  "create",
  "update",
  "restore",
  "activate",
  "deactivate",
  "delete",
] as const;
export type Actions = (typeof VALID_ACTIONS)[number];

export function isAction(action: unknown): action is Actions {
  return typeof action === "string" && (VALID_ACTIONS as readonly string[]).includes(action);
}

export async function extractSession(
  user: UserWithRoles,
  expiresAt?: string | null
): Promise<{
  session: AuthSessionOutput;
  jwtClaims: {
    userName: string;
    userEmail: string;
    roleNames: string[];
    permissionNames: string[];
    facilitiesNames: string[];
  };
}> {
  const roles: RoleOutput[] = [];
  const facilitiesMap = new Map<string, SessionFacilityOutput>();
  const effectiveMap = new Map<
    string,
    { id: string; scopeMode: string; allowedFacilityIds: Set<string> | null }
  >();
  let isGlobal = true;
  let hasActiveRoles = false;

  for (const ur of user.roles) {
    if (!ur.isActive) continue;
    hasActiveRoles = true;

    roles.push({
      id: ur.role.id,
      name: ur.role.name,
      displayName: ur.role.displayName,
      description: ur.role.description ?? null,
    });

    if (ur.scopeMode === "FACILITY_SET") {
      isGlobal = false;
      for (const scope of ur.facilities) {
        if (!facilitiesMap.has(scope.facility.id)) {
          facilitiesMap.set(scope.facility.id, {
            id: scope.facility.id,
            name: scope.facility.name,
          });
        }
      }
    }

    for (const urp of ur.permissions) {
      const permName = urp.permission.name;
      const existing = effectiveMap.get(permName);

      if (ur.scopeMode === "GLOBAL") {
        effectiveMap.set(permName, {
          id: urp.permission.id,
          scopeMode: urp.permission.scopeMode,
          allowedFacilityIds: null,
        });
      } else if (ur.scopeMode === "FACILITY_SET") {
        if (existing?.allowedFacilityIds === null) {
          continue;
        }

        const facilitySet = existing?.allowedFacilityIds ?? new Set<string>();
        for (const scope of ur.facilities) {
          facilitySet.add(scope.facility.id);
        }
        effectiveMap.set(permName, {
          id: urp.permission.id,
          scopeMode: urp.permission.scopeMode,
          allowedFacilityIds: facilitySet,
        });
      }
    }
  }

  const isRoot = user.roles.some((ur) => ur.isActive && ur.role.governanceLevel === "ROOT");
  const isSuperAdmin = user.roles.some(
    (ur) => ur.isActive && ur.role.governanceLevel === "SUPER_ADMIN"
  );

  if (isRoot) {
    isGlobal = true;
    const allPermissions = await prisma.permission.findMany({
      select: {
        id: true,
        name: true,
        scopeMode: true,
      },
    });

    for (const perm of allPermissions) {
      effectiveMap.set(perm.name, {
        id: perm.id,
        scopeMode: perm.scopeMode,
        allowedFacilityIds: null,
      });
    }
  }

  if (!hasActiveRoles) isGlobal = false;

  let facilities = [...facilitiesMap.values()];

  if (isRoot || isSuperAdmin) {
    const allFacilities = await prisma.facility.findMany({
      where: {
        isActive: true,
        isDeleted: false,
      },
      select: {
        id: true,
        name: true,
      },
    });
    facilities = allFacilities;
  }

  const effectivePermissions: EffectivePermissionOutput[] = [];
  for (const [name, { id, scopeMode, allowedFacilityIds }] of effectiveMap) {
    effectivePermissions.push({
      id,
      name,
      scopeMode,
      isGlobal: allowedFacilityIds === null,
      ...(allowedFacilityIds !== null && { allowedFacilityIds: [...allowedFacilityIds] }),
    });
  }

  const permissionNames = effectivePermissions.map((ep) => ep.name);

  const activeContext: ActiveContextOutput = {
    facilityId: null,
    facilityName: null,
    locationId: null,
    isGlobal,
  };

  const authUser = {
    id: user.id,
    fullName: user.fullName,
  };

  const session: AuthSessionOutput = {
    user: authUser,
    roles,
    permissions: permissionNames,
    effectivePermissions,
    facilities,
    activeContext,
    expiresAt: expiresAt ?? null,
  };

  return {
    session,
    jwtClaims: {
      userName: user.fullName,
      userEmail: user.email,
      roleNames: roles.map((r) => r.name),
      permissionNames,
      facilitiesNames: facilities.map((f) => f.name),
    },
  };
}

export function extractAction(permission: string): ActionContext {
  const [resource, action, scope] = permission.split(".");

  if (!resource || !action) {
    throw new Error(`Permissão inválida: ${permission}.`);
  }

  return {
    resource,
    action,
    scope,
  };
}

export function pick<T extends object, K extends keyof T>(obj: T, keys: readonly K[]): Pick<T, K> {
  const result = {} as Pick<T, K>;
  for (const key of keys) {
    if (key in obj) {
      result[key] = obj[key];
    }
  }
  return result;
}
