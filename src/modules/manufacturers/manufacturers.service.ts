import { badRequest, conflict, notFound } from "../../shared/errors/AppError";
import { pick } from "../../shared/utils/extractors";
import { manufacturerRepository } from "./manufacturers.repository";
import type {
  CreateManufacturerInput,
  DeepSearchManufacturerInput,
  QueryManufacturerInput,
  UpdateManufacturerInput,
} from "./manufacturers.schema";

const manufacturerStateKeys = [
  "name",
  "tradeName",
  "cnpj",
  "stateRegistration",
  "country",
  "website",
  "regulatoryCode",
  "cityId",
  "isActive",
] as const;

export const manufacturerService = {
  async getAll(query: QueryManufacturerInput) {
    return manufacturerRepository.findMany(query);
  },

  async deepSearch(query: DeepSearchManufacturerInput) {
    return manufacturerRepository.deepSearch(query);
  },

  async getById(id: string) {
    const manufacturer = await manufacturerRepository.findById(id);
    if (!manufacturer) {
      throw notFound("Fabricante não encontrado.", "Fabricante não existe");
    }
    return manufacturer;
  },

  async create(data: CreateManufacturerInput, userId: string) {
    if (data.cnpj) {
      const existing = await manufacturerRepository.findByCnpj(data.cnpj);
      if (existing) {
        throw conflict("Já existe um fabricante cadastrado com este CNPJ.", "CNPJ Duplicado");
      }
    }

    return manufacturerRepository.create(data, userId);
  },

  async update(id: string, data: UpdateManufacturerInput, userId: string) {
    const existing = await manufacturerRepository.findById(id);
    if (!existing) {
      throw notFound("Fabricante não encontrado.", "Fabricante não existe");
    }

    if (data.cnpj && data.cnpj !== existing.cnpj) {
      const duplicateCnpj = await manufacturerRepository.findByCnpj(data.cnpj);
      if (duplicateCnpj) {
        throw conflict("Já existe outro fabricante cadastrado com este CNPJ.", "CNPJ Duplicado");
      }
    }

    const existingState = pick(existing, manufacturerStateKeys);

    return manufacturerRepository.update(id, data, existingState, userId);
  },

  async delete(id: string, userId: string) {
    const existing = await manufacturerRepository.findById(id);
    if (!existing) {
      throw notFound("Fabricante não encontrado.", "Fabricante não existe");
    }

    if (existing._count && (existing._count.items > 0 || existing._count.batches > 0)) {
      throw badRequest(
        "Não é possível excluir um fabricante que possui itens ou lotes vinculados.",
        "Fabricante com Vínculos"
      );
    }

    const existingState = pick(existing, manufacturerStateKeys);

    return manufacturerRepository.softDelete(id, existingState, userId);
  },

  async getItems(id: string, page = 1, limit = 20) {
    const existing = await manufacturerRepository.findById(id);
    if (!existing) {
      throw notFound("Fabricante não encontrado.", "Fabricante não existe");
    }
    return manufacturerRepository.findItemsByManufacturerId(id, page, limit);
  },
};
