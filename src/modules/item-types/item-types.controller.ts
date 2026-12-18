import type { NextFunction, Request, Response } from "express";
import {
  createItemTypeSchema,
  itemTypeIdParamSchema,
  itemsByTypeQuerySchema,
  queryItemTypeSchema,
  updateItemTypeSchema,
} from "./item-types.schema";
import { itemTypeService } from "./item-types.service";

export async function getItemTypesController(req: Request, res: Response, next: NextFunction) {
  try {
    const query = queryItemTypeSchema.parse(req.query);
    const result = await itemTypeService.getAll(query);
    res.status(200).json({ status: "ok", ...result });
  } catch (error) {
    next(error);
  }
}

export async function getItemTypeByIdController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = itemTypeIdParamSchema.parse(req.params);
    const itemType = await itemTypeService.getById(id);
    res.status(200).json({ status: "ok", itemType });
  } catch (error) {
    next(error);
  }
}

export async function createItemTypeController(req: Request, res: Response, next: NextFunction) {
  try {
    const data = createItemTypeSchema.parse(req.body);
    const userId = req.user?.id as string;
    const itemType = await itemTypeService.create(data, userId);
    res.status(201).json({ status: "ok", itemType });
  } catch (error) {
    next(error);
  }
}

export async function updateItemTypeController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = itemTypeIdParamSchema.parse(req.params);
    const data = updateItemTypeSchema.parse(req.body);
    const userId = req.user?.id as string;
    const itemType = await itemTypeService.update(id, data, userId);
    res.status(200).json({ status: "ok", itemType });
  } catch (error) {
    next(error);
  }
}

export async function deleteItemTypeController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = itemTypeIdParamSchema.parse(req.params);
    const userId = req.user?.id as string;
    await itemTypeService.delete(id, userId);
    res.status(200).json({ status: "ok", message: "Tipo de item removido com sucesso." });
  } catch (error) {
    next(error);
  }
}

export async function restoreItemTypeController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = itemTypeIdParamSchema.parse(req.params);
    const userId = req.user?.id as string;
    const itemType = await itemTypeService.restore(id, userId);
    res.status(200).json({ status: "ok", itemType });
  } catch (error) {
    next(error);
  }
}

export async function getItemTypeItemsController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = itemTypeIdParamSchema.parse(req.params);
    const { page, limit } = itemsByTypeQuerySchema.parse(req.query);
    const result = await itemTypeService.getItems(id, page, limit);
    res.status(200).json({ status: "ok", ...result });
  } catch (error) {
    next(error);
  }
}
