import { Router } from "express";
import { authenticate } from "../../shared/middleware/authenticate";
import { authorize } from "../../shared/middleware/authorize";
import { resolveActiveFacility } from "../../shared/middleware/resolveActiveFacility";
import {
  createItemTypeController,
  deleteItemTypeController,
  getItemTypeByIdController,
  getItemTypeItemsController,
  getItemTypesController,
  restoreItemTypeController,
  updateItemTypeController,
} from "./item-types.controller";

const router = Router();

router.use(authenticate, resolveActiveFacility);

router.get("/", authorize("item_types.view"), getItemTypesController);
router.get("/:id", authorize("item_types.view"), getItemTypeByIdController);
router.get("/:id/items", authorize("item_types.view"), getItemTypeItemsController);
router.post("/", authorize("item_types.create"), createItemTypeController);
router.put("/:id", authorize("item_types.update"), updateItemTypeController);
router.patch("/:id/restore", authorize("item_types.restore"), restoreItemTypeController);
router.delete("/:id", authorize("item_types.delete"), deleteItemTypeController);

export { router as itemTypesRouter };
