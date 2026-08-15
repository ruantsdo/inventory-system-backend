import type { NextFunction, Request, Response } from "express";
import {
  createManufacturerSchema,
  queryManufacturerSchema,
  updateManufacturerSchema,
} from "./manufacturers.schema";
import { manufacturerService } from "./manufacturers.service";

export async function getManufacturersController(req: Request, res: Response, next: NextFunction) {
  try {
    const query = queryManufacturerSchema.parse(req.query);
    const result = await manufacturerService.getAll(query);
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
    const id = req.params.id as string;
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
    const id = req.params.id as string;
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
    const id = req.params.id as string;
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
    const id = req.params.id as string;
    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Number(req.query.limit) : 20;
    const result = await manufacturerService.getItems(id, page, limit);
    res.status(200).json({ status: "ok", ...result });
  } catch (error) {
    next(error);
  }
}
