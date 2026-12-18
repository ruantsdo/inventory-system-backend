import type { NextFunction, Request, Response } from "express";
import {
  createLocationSchema,
  deepSearchLocationSchema,
  locationIdParamSchema,
  queryLocationSchema,
  updateLocationSchema,
} from "./locations.schema";
import { locationService } from "./locations.service";

export async function getLocationsController(req: Request, res: Response, next: NextFunction) {
  try {
    const query = queryLocationSchema.parse(req.query);
    const activeFacilityId = req.user?.activeFacilityId as string;
    const result = await locationService.getAll(query, activeFacilityId);
    res.status(200).json({ status: "ok", ...result });
  } catch (error) {
    next(error);
  }
}

export async function deepSearchLocationsController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const query = deepSearchLocationSchema.parse(req.query);
    const activeFacilityId = req.user?.activeFacilityId as string;
    const result = await locationService.deepSearch(query, activeFacilityId);
    res.status(200).json({ status: "ok", ...result });
  } catch (error) {
    next(error);
  }
}

export async function getLocationByIdController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = locationIdParamSchema.parse(req.params);
    const activeFacilityId = req.user?.activeFacilityId as string;
    const location = await locationService.getById(id, activeFacilityId);
    res.status(200).json({ status: "ok", location });
  } catch (error) {
    next(error);
  }
}

export async function createLocationController(req: Request, res: Response, next: NextFunction) {
  try {
    const data = createLocationSchema.parse(req.body);
    const activeFacilityId = req.user?.activeFacilityId as string;
    const location = await locationService.create(data, activeFacilityId);
    res.status(201).json({ status: "ok", location });
  } catch (error) {
    next(error);
  }
}

export async function updateLocationController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = locationIdParamSchema.parse(req.params);
    const data = updateLocationSchema.parse(req.body);
    const activeFacilityId = req.user?.activeFacilityId as string;
    const location = await locationService.update(id, data, activeFacilityId);
    res.status(200).json({ status: "ok", location });
  } catch (error) {
    next(error);
  }
}

export async function deleteLocationController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = locationIdParamSchema.parse(req.params);
    const userId = req.user?.id as string;
    const activeFacilityId = req.user?.activeFacilityId as string;
    await locationService.delete(id, userId, activeFacilityId);
    res.status(200).json({ status: "ok", message: "Localização removida com sucesso." });
  } catch (error) {
    next(error);
  }
}

export async function restoreLocationController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = locationIdParamSchema.parse(req.params);
    const activeFacilityId = req.user?.activeFacilityId as string;
    const location = await locationService.restore(id, activeFacilityId);
    res.status(200).json({ status: "ok", location });
  } catch (error) {
    next(error);
  }
}

export async function activateLocationController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = locationIdParamSchema.parse(req.params);
    const activeFacilityId = req.user?.activeFacilityId as string;
    const location = await locationService.activate(id, activeFacilityId);
    res.status(200).json({ status: "ok", location });
  } catch (error) {
    next(error);
  }
}

export async function deactivateLocationController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = locationIdParamSchema.parse(req.params);
    const activeFacilityId = req.user?.activeFacilityId as string;
    const location = await locationService.deactivate(id, activeFacilityId);
    res.status(200).json({ status: "ok", location });
  } catch (error) {
    next(error);
  }
}
