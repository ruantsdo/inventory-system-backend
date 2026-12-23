import { badRequest, conflict, notFound } from "../../shared/errors/AppError";
import { pick } from "../../shared/utils/extractors";
import { itemTypeRepository } from "../item-types/item-types.repository";
import { manufacturerRepository } from "../manufacturers/manufacturers.repository";
import { supplierRepository } from "../suppliers/suppliers.repository";
import { itemRepository } from "./items.repository";
import {
  type CreateItemInput,
  type DeepSearchItemInput,
  type QueryItemInput,
  type UpdateItemInput,
  validateItemAttributes,
} from "./items.schema";

const itemStateKeys = [
  "identifier",
  "gtin",
  "name",
  "description",
  "itemTypeId",
  "unitOfMeasurement",
  "isActive",
  "attributes",
  "manufacturerId",
  "supplierId",
] as const;

function buildItemStateSnapshot(existing: {
  identifier: string;
  gtin: string | null;
  name: string;
  description: string | null;
  itemTypeId: string | null;
  unitOfMeasurement: string;
  unitSize: { toString(): string } | null;
  isActive: boolean;
  attributes: unknown;
  manufacturerId: string | null;
  supplierId: string | null;
}) {
  return {
    ...pick(existing, itemStateKeys),
    unitSize: existing.unitSize?.toString(),
  };
}

async function ensureRelationsExist(refs: {
  itemTypeId?: string | null | undefined;
  manufacturerId?: string | null | undefined;
  supplierId?: string | null | undefined;
}) {
  let itemTypeAttributesSchema: unknown = null;

  if (refs.itemTypeId) {
    const itemType = await itemTypeRepository.findById(refs.itemTypeId);
    if (!itemType) {
      throw notFound("Tipo de item não encontrado.", "Tipo de item não existe");
    }
    itemTypeAttributesSchema = itemType.attributesSchema;
  }

  if (refs.manufacturerId) {
    const manufacturer = await manufacturerRepository.findById(refs.manufacturerId);
    if (!manufacturer) {
      throw notFound("Fabricante não encontrado.", "Fabricante não existe");
    }
  }

  if (refs.supplierId) {
    const supplier = await supplierRepository.findById(refs.supplierId);
    if (!supplier) {
      throw notFound("Fornecedor não encontrado.", "Fornecedor não existe");
    }
  }

  return itemTypeAttributesSchema;
}

export const itemService = {
  async getAll(query: QueryItemInput) {
    return itemRepository.findMany(query);
  },

  async deepSearch(query: DeepSearchItemInput) {
    return itemRepository.deepSearch(query);
  },

  async getById(id: string) {
    const item = await itemRepository.findById(id);
    if (!item) {
      throw notFound("Item não encontrado.", "Item não existe");
    }
    return item;
  },

  async create(data: CreateItemInput, userId: string) {
    const existingByIdentifier = await itemRepository.findByIdentifier(data.identifier);
    if (existingByIdentifier) {
      throw conflict(
        existingByIdentifier.isDeleted
          ? "Já existe um item excluído com este identificador. Restaure-o em vez de criar outro."
          : "Já existe um item cadastrado com este identificador.",
        "Identificador Duplicado"
      );
    }

    if (data.gtin) {
      const existingByGtin = await itemRepository.findByGtin(data.gtin);
      if (existingByGtin) {
        throw conflict(
          existingByGtin.isDeleted
            ? "Já existe um item excluído com este GTIN."
            : "Já existe um item cadastrado com este GTIN.",
          "GTIN Duplicado"
        );
      }
    }

    const attributesSchema = await ensureRelationsExist({
      itemTypeId: data.itemTypeId,
      manufacturerId: data.manufacturerId,
      supplierId: data.supplierId,
    });

    if (data.itemTypeId && attributesSchema) {
      validateItemAttributes(data.attributes, attributesSchema);
    }

    return itemRepository.create(data, userId);
  },

  async update(id: string, data: UpdateItemInput, userId: string) {
    const existing = await itemRepository.findById(id);
    if (!existing) {
      throw notFound("Item não encontrado.", "Item não existe");
    }

    if (data.identifier && data.identifier !== existing.identifier) {
      const duplicateIdentifier = await itemRepository.findByIdentifier(data.identifier);
      if (duplicateIdentifier && duplicateIdentifier.id !== id) {
        throw conflict(
          duplicateIdentifier.isDeleted
            ? "Já existe um item excluído com este identificador."
            : "Já existe outro item cadastrado com este identificador.",
          "Identificador Duplicado"
        );
      }
    }

    if (data.gtin && data.gtin !== existing.gtin) {
      const duplicateGtin = await itemRepository.findByGtin(data.gtin);
      if (duplicateGtin && duplicateGtin.id !== id) {
        throw conflict(
          duplicateGtin.isDeleted
            ? "Já existe um item excluído com este GTIN."
            : "Já existe outro item cadastrado com este GTIN.",
          "GTIN Duplicado"
        );
      }
    }

    const effectiveItemTypeId =
      data.itemTypeId !== undefined ? data.itemTypeId : existing.itemTypeId;

    const attributesSchema = await ensureRelationsExist({
      itemTypeId:
        data.itemTypeId !== undefined
          ? data.itemTypeId
          : data.attributes !== undefined
            ? existing.itemTypeId
            : undefined,
      manufacturerId: data.manufacturerId,
      supplierId: data.supplierId,
    });

    if (
      effectiveItemTypeId &&
      attributesSchema &&
      (data.itemTypeId !== undefined || data.attributes !== undefined)
    ) {
      const effectiveAttributes =
        data.attributes !== undefined
          ? data.attributes
          : ((existing.attributes as Record<string, unknown> | null) ?? null);
      validateItemAttributes(effectiveAttributes, attributesSchema);
    }

    const existingState = buildItemStateSnapshot(existing);
    return itemRepository.update(id, data, existingState, userId);
  },

  async updateAttributes(id: string, attributes: Record<string, unknown> | null, userId: string) {
    const existing = await itemRepository.findById(id);
    if (!existing) {
      throw notFound("Item não encontrado.", "Item não existe");
    }

    if (existing.itemTypeId) {
      const itemType = await itemTypeRepository.findById(existing.itemTypeId);
      if (itemType?.attributesSchema) {
        validateItemAttributes(attributes, itemType.attributesSchema);
      }
    }

    const existingState = buildItemStateSnapshot(existing);
    return itemRepository.updateAttributes(id, attributes, existingState, userId);
  },

  async delete(id: string, userId: string) {
    const existing = await itemRepository.findById(id);
    if (!existing) {
      throw notFound("Item não encontrado.", "Item não existe");
    }

    if (
      existing._count &&
      (existing._count.batches > 0 ||
        existing._count.inventory > 0 ||
        existing._count.movements > 0 ||
        existing._count.requests > 0)
    ) {
      throw badRequest(
        "Não é possível excluir um item que possui lotes, saldo em estoque, movimentações ou solicitações vinculadas.",
        "Item com Vínculos"
      );
    }

    const existingState = buildItemStateSnapshot(existing);
    return itemRepository.softDelete(id, existingState, userId);
  },

  async restore(id: string, userId: string) {
    const existing = await itemRepository.findById(id, true);
    if (!existing) {
      throw notFound("Item não encontrado.", "Item não existe");
    }

    if (!existing.isDeleted) {
      throw badRequest("Este item não está excluído.", "Operação Inválida");
    }

    const existingState = {
      ...buildItemStateSnapshot(existing),
      isDeleted: existing.isDeleted,
    };

    return itemRepository.restore(id, existingState, userId);
  },

  async activate(id: string, userId: string) {
    return setItemActiveStatus(id, true, userId);
  },

  async deactivate(id: string, userId: string) {
    return setItemActiveStatus(id, false, userId);
  },

  async getBatches(id: string, page = 1, limit = 20) {
    const existing = await itemRepository.findById(id);
    if (!existing) {
      throw notFound("Item não encontrado.", "Item não existe");
    }
    return itemRepository.findBatchesByItemId(id, page, limit);
  },
};

async function setItemActiveStatus(id: string, isActive: boolean, userId: string) {
  const existing = await itemRepository.findById(id);
  if (!existing) {
    throw notFound("Item não encontrado.", "Item não existe");
  }

  if (existing.isActive === isActive) {
    throw badRequest(
      isActive ? "Este item já está ativo." : "Este item já está inativo.",
      "Operação Inválida"
    );
  }

  const existingState = buildItemStateSnapshot(existing);
  return itemRepository.setActiveStatus(id, isActive, existingState, userId);
}
