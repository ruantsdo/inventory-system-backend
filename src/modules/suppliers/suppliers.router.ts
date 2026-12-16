import { Router } from "express";
import { authenticate } from "../../shared/middleware/authenticate";
import { authorize } from "../../shared/middleware/authorize";
import { resolveActiveFacility } from "../../shared/middleware/resolveActiveFacility";
import {
  activateSupplierController,
  createSupplierController,
  deactivateSupplierController,
  deepSearchSuppliersController,
  deleteSupplierController,
  getSupplierByIdController,
  getSupplierItemsController,
  getSuppliersController,
  restoreSupplierController,
  updateSupplierController,
} from "./suppliers.controller";

const router = Router();

router.use(authenticate, resolveActiveFacility);

router.get("/", authorize("suppliers.view"), getSuppliersController);
router.get("/search", authorize("suppliers.view"), deepSearchSuppliersController);
router.get("/:id", authorize("suppliers.view"), getSupplierByIdController);
router.get("/:id/items", authorize("suppliers.view"), getSupplierItemsController);
router.post("/", authorize("suppliers.create"), createSupplierController);
router.put("/:id", authorize("suppliers.update"), updateSupplierController);
router.patch("/:id/restore", authorize("suppliers.restore"), restoreSupplierController);
router.patch("/:id/activate", authorize("suppliers.activate"), activateSupplierController);
router.patch("/:id/deactivate", authorize("suppliers.deactivate"), deactivateSupplierController);
router.delete("/:id", authorize("suppliers.delete"), deleteSupplierController);

export { router as suppliersRouter };
