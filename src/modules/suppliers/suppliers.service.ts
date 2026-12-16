import { badRequest, conflict, notFound } from "../../shared/errors/AppError";
import { pick } from "../../shared/utils/extractors";
import { supplierRepository } from "./suppliers.repository";
import type {
  CreateSupplierInput,
  DeepSearchSupplierInput,
  QuerySupplierInput,
  UpdateSupplierInput,
} from "./suppliers.schema";

const supplierStateKeys = [
  "name",
  "tradeName",
  "cnpj",
  "stateRegistration",
  "country",
  "website",
  "regulatoryCode",
  "cityId",
  "defaultLeadTimeDays",
  "paymentTerms",
  "notes",
  "isActive",
] as const;

export const supplierService = {
  async getAll(query: QuerySupplierInput) {
    return supplierRepository.findMany(query);
  },

  async deepSearch(query: DeepSearchSupplierInput) {
    return supplierRepository.deepSearch(query);
  },

  async getById(id: string) {
    const supplier = await supplierRepository.findById(id);
    if (!supplier) {
      throw notFound("Fornecedor não encontrado.", "Fornecedor não existe");
    }
    return supplier;
  },

  async create(data: CreateSupplierInput, userId: string) {
    if (data.cnpj) {
      const existing = await supplierRepository.findByCnpj(data.cnpj);
      if (existing) {
        throw conflict("Já existe um fornecedor cadastrado com este CNPJ.", "CNPJ Duplicado");
      }
    }

    return supplierRepository.create(data, userId);
  },

  async update(id: string, data: UpdateSupplierInput, userId: string) {
    const existing = await supplierRepository.findById(id);
    if (!existing) {
      throw notFound("Fornecedor não encontrado.", "Fornecedor não existe");
    }

    if (data.cnpj && data.cnpj !== existing.cnpj) {
      const duplicateCnpj = await supplierRepository.findByCnpj(data.cnpj);
      if (duplicateCnpj) {
        throw conflict("Já existe outro fornecedor cadastrado com este CNPJ.", "CNPJ Duplicado");
      }
    }

    const existingState = {
      ...pick(existing, supplierStateKeys),
      minOrderValue: existing.minOrderValue?.toString(),
    };

    return supplierRepository.update(id, data, existingState, userId);
  },

  async delete(id: string, userId: string) {
    const existing = await supplierRepository.findById(id);
    if (!existing) {
      throw notFound("Fornecedor não encontrado.", "Fornecedor não existe");
    }

    if (existing._count && (existing._count.items > 0 || existing._count.batches > 0)) {
      throw badRequest(
        "Não é possível excluir um fornecedor que possui itens ou lotes vinculados.",
        "Fornecedor com Vínculos"
      );
    }

    const existingState = {
      ...pick(existing, supplierStateKeys),
      minOrderValue: existing.minOrderValue?.toString(),
    };

    return supplierRepository.softDelete(id, existingState, userId);
  },

  async getItems(id: string, page = 1, limit = 20) {
    const existing = await supplierRepository.findById(id);
    if (!existing) {
      throw notFound("Fornecedor não encontrado.", "Fornecedor não existe");
    }
    return supplierRepository.findItemsBySupplierId(id, page, limit);
  },
};
