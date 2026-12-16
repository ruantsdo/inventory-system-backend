import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import {
  createSupplierSchema,
  deepSearchSupplierSchema,
  querySupplierSchema,
  supplierIdParamSchema,
  updateSupplierSchema,
} from "./suppliers.schema";
import { supplierService } from "./suppliers.service";

const itemsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export async function getSuppliersController(req: Request, res: Response, next: NextFunction) {
  try {
    const query = querySupplierSchema.parse(req.query);
    const result = await supplierService.getAll(query);
    res.status(200).json({ status: "ok", ...result });
  } catch (error) {
    next(error);
  }
}

export async function deepSearchSuppliersController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const query = deepSearchSupplierSchema.parse(req.query);
    const result = await supplierService.deepSearch(query);
    res.status(200).json({ status: "ok", ...result });
  } catch (error) {
    next(error);
  }
}

export async function getSupplierByIdController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = supplierIdParamSchema.parse(req.params);
    const supplier = await supplierService.getById(id);
    res.status(200).json({ status: "ok", supplier });
  } catch (error) {
    next(error);
  }
}

export async function createSupplierController(req: Request, res: Response, next: NextFunction) {
  try {
    const data = createSupplierSchema.parse(req.body);
    const userId = req.user?.id as string;
    const supplier = await supplierService.create(data, userId);
    res.status(201).json({ status: "ok", supplier });
  } catch (error) {
    next(error);
  }
}

export async function updateSupplierController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = supplierIdParamSchema.parse(req.params);
    const data = updateSupplierSchema.parse(req.body);
    const userId = req.user?.id as string;
    const supplier = await supplierService.update(id, data, userId);
    res.status(200).json({ status: "ok", supplier });
  } catch (error) {
    next(error);
  }
}

export async function deleteSupplierController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = supplierIdParamSchema.parse(req.params);
    const userId = req.user?.id as string;
    await supplierService.delete(id, userId);
    res.status(200).json({ status: "ok", message: "Fornecedor removido com sucesso." });
  } catch (error) {
    next(error);
  }
}

export async function getSupplierItemsController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = supplierIdParamSchema.parse(req.params);
    const { page, limit } = itemsQuerySchema.parse(req.query);
    const result = await supplierService.getItems(id, page, limit);
    res.status(200).json({ status: "ok", ...result });
  } catch (error) {
    next(error);
  }
}

export async function restoreSupplierController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = supplierIdParamSchema.parse(req.params);
    const userId = req.user?.id as string;
    const supplier = await supplierService.restore(id, userId);
    res.status(200).json({ status: "ok", supplier });
  } catch (error) {
    next(error);
  }
}

export async function activateSupplierController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = supplierIdParamSchema.parse(req.params);
    const userId = req.user?.id as string;
    const supplier = await supplierService.activate(id, userId);
    res.status(200).json({ status: "ok", supplier });
  } catch (error) {
    next(error);
  }
}

export async function deactivateSupplierController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = supplierIdParamSchema.parse(req.params);
    const userId = req.user?.id as string;
    const supplier = await supplierService.deactivate(id, userId);
    res.status(200).json({ status: "ok", supplier });
  } catch (error) {
    next(error);
  }
}
