import type { NextFunction, Request, Response } from "express";
import {
  adjustBatchSchema,
  batchIdParamSchema,
  createBatchSchema,
  deepSearchBatchSchema,
  expireBatchSchema,
  quarantineBatchSchema,
  queryBatchSchema,
  receiveBatchSchema,
  releaseBatchSchema,
  updateBatchSchema,
} from "./batches.schema";
import { batchService } from "./batches.service";

export async function getBatchesController(req: Request, res: Response, next: NextFunction) {
  try {
    const query = queryBatchSchema.parse(req.query);
    const result = await batchService.getAll(query);
    res.status(200).json({ status: "ok", ...result });
  } catch (error) {
    next(error);
  }
}

export async function getAvailableBatchesController(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const query = queryBatchSchema.parse(req.query);
    const result = await batchService.getAvailable(query);
    res.status(200).json({ status: "ok", ...result });
  } catch (error) {
    next(error);
  }
}

export async function deepSearchBatchesController(req: Request, res: Response, next: NextFunction) {
  try {
    const query = deepSearchBatchSchema.parse(req.query);
    const result = await batchService.deepSearch(query);
    res.status(200).json({ status: "ok", ...result });
  } catch (error) {
    next(error);
  }
}

export async function getBatchByIdController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = batchIdParamSchema.parse(req.params);
    const batch = await batchService.getById(id);
    res.status(200).json({ status: "ok", batch });
  } catch (error) {
    next(error);
  }
}

export async function createBatchController(req: Request, res: Response, next: NextFunction) {
  try {
    const data = createBatchSchema.parse(req.body);
    const userId = req.user?.id as string;
    const batch = await batchService.create(data, userId);
    res.status(201).json({ status: "ok", batch });
  } catch (error) {
    next(error);
  }
}

export async function updateBatchController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = batchIdParamSchema.parse(req.params);
    const data = updateBatchSchema.parse(req.body);
    const userId = req.user?.id as string;
    const batch = await batchService.update(id, data, userId, req.user?.activeFacilityId);
    res.status(200).json({ status: "ok", batch });
  } catch (error) {
    next(error);
  }
}

export async function deleteBatchController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = batchIdParamSchema.parse(req.params);
    const userId = req.user?.id as string;
    await batchService.delete(id, userId);
    res.status(200).json({ status: "ok", message: "Lote removido com sucesso." });
  } catch (error) {
    next(error);
  }
}

export async function restoreBatchController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = batchIdParamSchema.parse(req.params);
    const userId = req.user?.id as string;
    const batch = await batchService.restore(id, userId);
    res.status(200).json({ status: "ok", batch });
  } catch (error) {
    next(error);
  }
}

export async function quarantineBatchController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = batchIdParamSchema.parse(req.params);
    const data = quarantineBatchSchema.parse(req.body);
    const userId = req.user?.id as string;
    const batch = await batchService.quarantine(id, data, userId);
    res.status(200).json({ status: "ok", batch });
  } catch (error) {
    next(error);
  }
}

export async function releaseBatchController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = batchIdParamSchema.parse(req.params);
    const data = releaseBatchSchema.parse(req.body ?? {});
    const userId = req.user?.id as string;
    const batch = await batchService.release(id, data, userId);
    res.status(200).json({ status: "ok", batch });
  } catch (error) {
    next(error);
  }
}

export async function expireBatchController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = batchIdParamSchema.parse(req.params);
    const data = expireBatchSchema.parse(req.body ?? {});
    const userId = req.user?.id as string;
    const batch = await batchService.expire(id, data, userId);
    res.status(200).json({ status: "ok", batch });
  } catch (error) {
    next(error);
  }
}

export async function receiveBatchController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = batchIdParamSchema.parse(req.params);
    const data = receiveBatchSchema.parse(req.body);
    const userId = req.user?.id as string;
    const batch = await batchService.receive(id, data, userId);
    res.status(200).json({ status: "ok", batch });
  } catch (error) {
    next(error);
  }
}

export async function adjustBatchController(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = batchIdParamSchema.parse(req.params);
    const data = adjustBatchSchema.parse(req.body);
    const userId = req.user?.id as string;
    const batch = await batchService.adjust(id, data, userId);
    res.status(200).json({ status: "ok", batch });
  } catch (error) {
    next(error);
  }
}
