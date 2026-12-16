import { Router } from "express";
import { authenticate } from "../../shared/middleware/authenticate";
import { authorize } from "../../shared/middleware/authorize";
import { resolveActiveFacility } from "../../shared/middleware/resolveActiveFacility";
import {
  activateManufacturerController,
  createManufacturerController,
  deactivateManufacturerController,
  deepSearchManufacturersController,
  deleteManufacturerController,
  getManufacturerByIdController,
  getManufacturerItemsController,
  getManufacturersController,
  restoreManufacturerController,
  updateManufacturerController,
} from "./manufacturers.controller";

const router = Router();

router.use(authenticate, resolveActiveFacility);

router.get("/", authorize("manufacturers.view"), getManufacturersController);
router.get("/search", authorize("manufacturers.view"), deepSearchManufacturersController);
router.get("/:id", authorize("manufacturers.view"), getManufacturerByIdController);
router.get("/:id/items", authorize("manufacturers.view"), getManufacturerItemsController);
router.post("/", authorize("manufacturers.create"), createManufacturerController);
router.put("/:id", authorize("manufacturers.update"), updateManufacturerController);
router.patch("/:id/restore", authorize("manufacturers.restore"), restoreManufacturerController);
router.patch("/:id/activate", authorize("manufacturers.activate"), activateManufacturerController);
router.patch(
  "/:id/deactivate",
  authorize("manufacturers.deactivate"),
  deactivateManufacturerController
);
router.delete("/:id", authorize("manufacturers.delete"), deleteManufacturerController);

export { router as manufacturersRouter };
