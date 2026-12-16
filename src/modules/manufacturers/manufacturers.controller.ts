import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import {
  createManufacturerSchema,
  deepSearchManufacturerSchema,
  manufacturerIdParamSchema,
  queryManufacturerSchema,
  updateManufacturerSchema,
} from "./manufacturers.schema";
import { manufacturerService } from "./manufacturers.service";

const itemsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export async function getManufacturersController(req: Request, res: Response, next: NextFunction) {
  try {
    const query = queryManufacturerSchema.parse(req.query);
    const result = await manufacturerService.getAll(query);
    res.status(200).json({ status: "ok", ...result });
  } catch (error) {
    next(error);
  }
}

export async function deepSearchManufacturersController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const query = deepSearchManufacturerSchema.parse(req.query);
    const result = await manufacturerService.deepSearch(query);
    res.status(200).json({ status: "ok", ...result });
  } catch (error) {
    next(error);
  }
}

export async function getManufacturerByIdController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = manufacturerIdParamSchema.parse(req.params);
    const manufacturer = await manufacturerService.getById(id);
    res.status(200).json({ status: "ok", manufacturer });
  } catch (error) {
    next(error);
  }
}

export async function createManufacturerController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const data = createManufacturerSchema.parse(req.body);
    const userId = req.user?.id as string;
    const manufacturer = await manufacturerService.create(data, userId);
    res.status(201).json({ status: "ok", manufacturer });
  } catch (error) {
    next(error);
  }
}

export async function updateManufacturerController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = manufacturerIdParamSchema.parse(req.params);
    const data = updateManufacturerSchema.parse(req.body);
    const userId = req.user?.id as string;
    const manufacturer = await manufacturerService.update(id, data, userId);
    res.status(200).json({ status: "ok", manufacturer });
  } catch (error) {
    next(error);
  }
}

export async function deleteManufacturerController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = manufacturerIdParamSchema.parse(req.params);
    const userId = req.user?.id as string;
    await manufacturerService.delete(id, userId);
    res.status(200).json({ status: "ok", message: "Fabricante removido com sucesso." });
  } catch (error) {
    next(error);
  }
}

export async function getManufacturerItemsController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = manufacturerIdParamSchema.parse(req.params);
    const { page, limit } = itemsQuerySchema.parse(req.query);
    const result = await manufacturerService.getItems(id, page, limit);
    res.status(200).json({ status: "ok", ...result });
  } catch (error) {
    next(error);
  }
}

export async function restoreManufacturerController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = manufacturerIdParamSchema.parse(req.params);
    const userId = req.user?.id as string;
    const manufacturer = await manufacturerService.restore(id, userId);
    res.status(200).json({ status: "ok", manufacturer });
  } catch (error) {
    next(error);
  }
}

export async function activateManufacturerController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = manufacturerIdParamSchema.parse(req.params);
    const userId = req.user?.id as string;
    const manufacturer = await manufacturerService.activate(id, userId);
    res.status(200).json({ status: "ok", manufacturer });
  } catch (error) {
    next(error);
  }
}

export async function deactivateManufacturerController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = manufacturerIdParamSchema.parse(req.params);
    const userId = req.user?.id as string;
    const manufacturer = await manufacturerService.deactivate(id, userId);
    res.status(200).json({ status: "ok", manufacturer });
  } catch (error) {
    next(error);
  }
}
