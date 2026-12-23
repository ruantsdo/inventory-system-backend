import { Router } from "express";
import { authenticate } from "../../shared/middleware/authenticate";
import { authorize } from "../../shared/middleware/authorize";
import { resolveActiveFacility } from "../../shared/middleware/resolveActiveFacility";
import {
  adjustBatchController,
  createBatchController,
  deepSearchBatchesController,
  deleteBatchController,
  expireBatchController,
  getAvailableBatchesController,
  getBatchByIdController,
  getBatchesController,
  quarantineBatchController,
  receiveBatchController,
  releaseBatchController,
  restoreBatchController,
  updateBatchController,
} from "./batches.controller";

const router = Router();

router.use(authenticate, resolveActiveFacility);

router.get("/", authorize("batches.view"), getBatchesController);
router.get("/available", authorize("batches.view"), getAvailableBatchesController);
router.get("/search", authorize("batches.view"), deepSearchBatchesController);
router.get("/:id", authorize("batches.view"), getBatchByIdController);
router.post("/", authorize("batches.create"), createBatchController);
router.put(
  "/:id",
  authorize(["batches.update", "batches.update_expired_date"]),
  updateBatchController
);
router.patch("/:id/restore", authorize("batches.restore"), restoreBatchController);
router.patch("/:id/quarantine", authorize("batches.quarantine"), quarantineBatchController);
router.patch("/:id/release", authorize("batches.release"), releaseBatchController);
router.patch("/:id/expire", authorize("batches.expire"), expireBatchController);
router.patch("/:id/receive", authorize("batches.receive"), receiveBatchController);
router.patch("/:id/adjust", authorize("batches.adjust"), adjustBatchController);
router.delete("/:id", authorize("batches.delete"), deleteBatchController);

export { router as batchesRouter };
