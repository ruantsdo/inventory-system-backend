import { badRequest, conflict, notFound } from "../../shared/errors/AppError";
import { pick } from "../../shared/utils/extractors";
import { locationRepository } from "./locations.repository";
import {
  type CreateLocationInput,
  type DeepSearchLocationInput,
  type QueryLocationInput,
  type UpdateLocationInput,
  assertLocationFacilityScope,
  resolveCreateFacilityId,
  resolveFacilityFilter,
} from "./locations.schema";

const locationStateKeys = ["facilityId", "code", "name", "description", "isActive"] as const;

export const locationService = {
  async getAll(query: QueryLocationInput, activeFacilityId: string) {
    const resolvedFacilityId = resolveFacilityFilter(activeFacilityId, query.facilityId);
    const { facilityId: _ignored, ...rest } = query;
    return locationRepository.findMany({
      ...rest,
      ...(resolvedFacilityId !== undefined && { facilityId: resolvedFacilityId }),
    });
  },

  async deepSearch(query: DeepSearchLocationInput, activeFacilityId: string) {
    const resolvedFacilityId = resolveFacilityFilter(activeFacilityId, query.facilityId);
    const { facilityId: _ignored, ...rest } = query;
    return locationRepository.deepSearch({
      ...rest,
      ...(resolvedFacilityId !== undefined && { facilityId: resolvedFacilityId }),
    });
  },

  async getById(id: string, activeFacilityId: string) {
    const location = await locationRepository.findById(id);
    if (!location) {
      throw notFound("Localização não encontrada.", "Localização não existe");
    }

    assertLocationFacilityScope(activeFacilityId, location.facilityId);
    return location;
  },

  async create(data: CreateLocationInput, activeFacilityId: string) {
    const facilityId = resolveCreateFacilityId(activeFacilityId, data.facilityId);

    if (!(await locationRepository.facilityExists(facilityId))) {
      throw notFound("Unidade não encontrada ou inativa.", "Unidade inválida");
    }

    const existing = await locationRepository.findByFacilityAndCode(facilityId, data.code);
    if (existing) {
      throw conflict(
        existing.isDeleted
          ? "Já existe uma localização excluída com este código nesta unidade. Restaure-a em vez de criar outra."
          : "Já existe uma localização cadastrada com este código nesta unidade.",
        "Código Duplicado"
      );
    }

    return locationRepository.create({ ...data, facilityId });
  },

  async update(id: string, data: UpdateLocationInput, activeFacilityId: string) {
    const existing = await locationRepository.findById(id);
    if (!existing) {
      throw notFound("Localização não encontrada.", "Localização não existe");
    }

    assertLocationFacilityScope(activeFacilityId, existing.facilityId);

    if (data.code && data.code !== existing.code) {
      const duplicate = await locationRepository.findByFacilityAndCode(
        existing.facilityId,
        data.code
      );
      if (duplicate && duplicate.id !== id) {
        throw conflict(
          duplicate.isDeleted
            ? "Já existe uma localização excluída com este código nesta unidade."
            : "Já existe outra localização cadastrada com este código nesta unidade.",
          "Código Duplicado"
        );
      }
    }

    const existingState = pick(existing, locationStateKeys);
    return locationRepository.update(id, data, existingState);
  },

  async delete(id: string, userId: string, activeFacilityId: string) {
    const existing = await locationRepository.findById(id);
    if (!existing) {
      throw notFound("Localização não encontrada.", "Localização não existe");
    }

    assertLocationFacilityScope(activeFacilityId, existing.facilityId);

    if (
      existing._count &&
      (existing._count.inventory > 0 ||
        existing._count.movements > 0 ||
        existing._count.itemRequests > 0)
    ) {
      throw badRequest(
        "Não é possível excluir uma localização que possui saldo em estoque, movimentações ou solicitações vinculadas.",
        "Localização com Vínculos"
      );
    }

    const existingState = pick(existing, locationStateKeys);
    return locationRepository.softDelete(id, existingState, userId);
  },

  async restore(id: string, activeFacilityId: string) {
    const existing = await locationRepository.findById(id, true);
    if (!existing) {
      throw notFound("Localização não encontrada.", "Localização não existe");
    }

    assertLocationFacilityScope(activeFacilityId, existing.facilityId);

    if (!existing.isDeleted) {
      throw badRequest("Esta localização não está excluída.", "Operação Inválida");
    }

    const existingState = {
      ...pick(existing, locationStateKeys),
      isDeleted: existing.isDeleted,
    };

    return locationRepository.restore(id, existingState);
  },

  async activate(id: string, activeFacilityId: string) {
    return setLocationActiveStatus(id, true, activeFacilityId);
  },

  async deactivate(id: string, activeFacilityId: string) {
    return setLocationActiveStatus(id, false, activeFacilityId);
  },
};

async function setLocationActiveStatus(id: string, isActive: boolean, activeFacilityId: string) {
  const existing = await locationRepository.findById(id);
  if (!existing) {
    throw notFound("Localização não encontrada.", "Localização não existe");
  }

  assertLocationFacilityScope(activeFacilityId, existing.facilityId);

  if (existing.isActive === isActive) {
    throw badRequest(
      isActive ? "Esta localização já está ativa." : "Esta localização já está inativa.",
      "Operação Inválida"
    );
  }

  const existingState = pick(existing, locationStateKeys);
  return locationRepository.setActiveStatus(id, isActive, existingState);
}
