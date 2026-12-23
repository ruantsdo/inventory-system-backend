import type { NextFunction, Request, Response } from "express";
import {
  createItemSchema,
  deepSearchItemSchema,
  itemBatchesQuerySchema,
  itemIdParamSchema,
  queryItemSchema,
  updateItemAttributesSchema,
  updateItemSchema,
} from "./items.schema";
import { itemService } from "./items.service";

export async function getItemsController(req: Request, res: Response, next: NextFunction) {
  try {
    const query = queryItemSchema.parse(req.query);
    const result = await itemService.getAll(query);
    res.status(200).json({ status: "ok", ...result });
  } catch (error) {
    next(error);
  }
}

export async function deepSearchItemsController(req: Request, res: Response, next: NextFunction) {
  try {
    const query = deepSearchItemSchema.parse(req.query);
    const result = await itemService.deepSearch(query);
    res.status(200).json({ status: "ok", ...result });
  } catch (error) {
    next(error);
  }
}

export async function getItemByIdController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = itemIdParamSchema.parse(req.params);
    const item = await itemService.getById(id);
    res.status(200).json({ status: "ok", item });
  } catch (error) {
    next(error);
  }
}

export async function createItemController(req: Request, res: Response, next: NextFunction) {
  try {
    const data = createItemSchema.parse(req.body);
    const userId = req.user?.id as string;
    const item = await itemService.create(data, userId);
    res.status(201).json({ status: "ok", item });
  } catch (error) {
    next(error);
  }
}

export async function updateItemController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = itemIdParamSchema.parse(req.params);
    const data = updateItemSchema.parse(req.body);
    const userId = req.user?.id as string;
    const item = await itemService.update(id, data, userId);
    res.status(200).json({ status: "ok", item });
  } catch (error) {
    next(error);
  }
}

export async function updateItemAttributesController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = itemIdParamSchema.parse(req.params);
    const { attributes } = updateItemAttributesSchema.parse(req.body);
    const userId = req.user?.id as string;
    const item = await itemService.updateAttributes(id, attributes, userId);
    res.status(200).json({ status: "ok", item });
  } catch (error) {
    next(error);
  }
}

export async function deleteItemController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = itemIdParamSchema.parse(req.params);
    const userId = req.user?.id as string;
    await itemService.delete(id, userId);
    res.status(200).json({ status: "ok", message: "Item removido com sucesso." });
  } catch (error) {
    next(error);
  }
}

export async function restoreItemController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = itemIdParamSchema.parse(req.params);
    const userId = req.user?.id as string;
    const item = await itemService.restore(id, userId);
    res.status(200).json({ status: "ok", item });
  } catch (error) {
    next(error);
  }
}

export async function activateItemController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = itemIdParamSchema.parse(req.params);
    const userId = req.user?.id as string;
    const item = await itemService.activate(id, userId);
    res.status(200).json({ status: "ok", item });
  } catch (error) {
    next(error);
  }
}

export async function deactivateItemController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = itemIdParamSchema.parse(req.params);
    const userId = req.user?.id as string;
    const item = await itemService.deactivate(id, userId);
    res.status(200).json({ status: "ok", item });
  } catch (error) {
    next(error);
  }
}

export async function getItemBatchesController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = itemIdParamSchema.parse(req.params);
    const { page, limit } = itemBatchesQuerySchema.parse(req.query);
    const result = await itemService.getBatches(id, page, limit);
    res.status(200).json({ status: "ok", ...result });
  } catch (error) {
    next(error);
  }
}
