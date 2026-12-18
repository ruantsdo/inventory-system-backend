import { Router } from "express";
import { authenticate } from "../../shared/middleware/authenticate";
import { authorize } from "../../shared/middleware/authorize";
import { resolveActiveFacility } from "../../shared/middleware/resolveActiveFacility";
import {
  activateLocationController,
  createLocationController,
  deactivateLocationController,
  deepSearchLocationsController,
  deleteLocationController,
  getLocationByIdController,
  getLocationsController,
  restoreLocationController,
  updateLocationController,
} from "./locations.controller";

const router = Router();

router.use(authenticate, resolveActiveFacility);

router.get("/", authorize("locations.view"), getLocationsController);
router.get("/search", authorize("locations.view"), deepSearchLocationsController);
router.get("/:id", authorize("locations.view"), getLocationByIdController);
router.post("/", authorize("locations.create"), createLocationController);
router.put("/:id", authorize("locations.update"), updateLocationController);
router.patch("/:id/restore", authorize("locations.restore"), restoreLocationController);
router.patch("/:id/activate", authorize("locations.activate"), activateLocationController);
router.patch("/:id/deactivate", authorize("locations.deactivate"), deactivateLocationController);
router.delete("/:id", authorize("locations.delete"), deleteLocationController);

export { router as locationsRouter };
