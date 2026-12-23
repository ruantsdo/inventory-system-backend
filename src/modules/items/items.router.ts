import { Router } from "express";
import { authenticate } from "../../shared/middleware/authenticate";
import { authorize } from "../../shared/middleware/authorize";
import { resolveActiveFacility } from "../../shared/middleware/resolveActiveFacility";
import {
  activateItemController,
  createItemController,
  deactivateItemController,
  deepSearchItemsController,
  deleteItemController,
  getItemBatchesController,
  getItemByIdController,
  getItemsController,
  restoreItemController,
  updateItemAttributesController,
  updateItemController,
} from "./items.controller";

const router = Router();

router.use(authenticate, resolveActiveFacility);

router.get("/", authorize("items.view"), getItemsController);
router.get("/search", authorize("items.view"), deepSearchItemsController);
router.get("/:id", authorize("items.view"), getItemByIdController);
router.get(
  "/:id/batches",
  authorize("items.view"),
  authorize("batches.view"),
  getItemBatchesController
);
router.post("/", authorize("items.create"), createItemController);
router.put("/:id", authorize("items.update"), updateItemController);
router.patch(
  "/:id/attributes",
  authorize("items.manage_attributes"),
  updateItemAttributesController
);
router.patch("/:id/activate", authorize("items.activate"), activateItemController);
router.patch("/:id/deactivate", authorize("items.deactivate"), deactivateItemController);
router.patch("/:id/restore", authorize("items.restore"), restoreItemController);
router.delete("/:id", authorize("items.delete"), deleteItemController);

export { router as itemsRouter };
