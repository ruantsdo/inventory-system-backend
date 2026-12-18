import { badRequest, conflict, notFound } from "../../shared/errors/AppError";
import { pick } from "../../shared/utils/extractors";
import { itemTypeRepository } from "./item-types.repository";
import type {
  CreateItemTypeInput,
  QueryItemTypeInput,
  UpdateItemTypeInput,
} from "./item-types.schema";

const itemTypeStateKeys = ["slug", "title", "description", "attributesSchema"] as const;

export const itemTypeService = {
  async getAll(query: QueryItemTypeInput) {
    return itemTypeRepository.findMany(query);
  },

  async getById(id: string) {
    const itemType = await itemTypeRepository.findById(id);
    if (!itemType) {
      throw notFound("Tipo de item não encontrado.", "Tipo de item não existe");
    }
    return itemType;
  },

  async create(data: CreateItemTypeInput, userId: string) {
    const existing = await itemTypeRepository.findBySlug(data.slug);
    if (existing) {
      throw conflict(
        existing.isDeleted
          ? "Já existe um tipo de item excluído com este slug. Restaure-o em vez de criar outro."
          : "Já existe um tipo de item cadastrado com este slug.",
        "Slug Duplicado"
      );
    }

    return itemTypeRepository.create(data, userId);
  },

  async update(id: string, data: UpdateItemTypeInput, userId: string) {
    const existing = await itemTypeRepository.findById(id);
    if (!existing) {
      throw notFound("Tipo de item não encontrado.", "Tipo de item não existe");
    }

    if (data.slug && data.slug !== existing.slug) {
      const duplicate = await itemTypeRepository.findBySlug(data.slug);
      if (duplicate && duplicate.id !== id) {
        throw conflict(
          duplicate.isDeleted
            ? "Já existe um tipo de item excluído com este slug."
            : "Já existe outro tipo de item cadastrado com este slug.",
          "Slug Duplicado"
        );
      }
    }

    const existingState = pick(existing, itemTypeStateKeys);
    return itemTypeRepository.update(id, data, existingState, userId);
  },

  async delete(id: string, userId: string) {
    const existing = await itemTypeRepository.findById(id);
    if (!existing) {
      throw notFound("Tipo de item não encontrado.", "Tipo de item não existe");
    }

    if (existing._count && existing._count.items > 0) {
      throw badRequest(
        "Não é possível excluir um tipo de item que possui itens vinculados.",
        "Tipo de Item com Vínculos"
      );
    }

    const existingState = pick(existing, itemTypeStateKeys);
    return itemTypeRepository.softDelete(id, existingState, userId);
  },

  async restore(id: string, userId: string) {
    const existing = await itemTypeRepository.findById(id, true);
    if (!existing) {
      throw notFound("Tipo de item não encontrado.", "Tipo de item não existe");
    }

    if (!existing.isDeleted) {
      throw badRequest("Este tipo de item não está excluído.", "Operação Inválida");
    }

    const existingState = {
      ...pick(existing, itemTypeStateKeys),
      isDeleted: existing.isDeleted,
    };

    return itemTypeRepository.restore(id, existingState, userId);
  },

  async getItems(id: string, page = 1, limit = 20) {
    const existing = await itemTypeRepository.findById(id);
    if (!existing) {
      throw notFound("Tipo de item não encontrado.", "Tipo de item não existe");
    }
    return itemTypeRepository.findItemsByItemTypeId(id, page, limit);
  },
};
