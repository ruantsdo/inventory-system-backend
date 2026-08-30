import { Router } from "express";
import { authenticate } from "../../shared/middleware/authenticate";
import { authorize } from "../../shared/middleware/authorize";
import { resolveActiveFacility } from "../../shared/middleware/resolveActiveFacility";
import {
  createSupplierController,
  deepSearchSuppliersController,
  deleteSupplierController,
  getSupplierByIdController,
  getSupplierItemsController,
  getSuppliersController,
  updateSupplierController,
} from "./suppliers.controller";

const router = Router();

router.use(authenticate, resolveActiveFacility, authorize("suppliers.view"));

router.get("/", getSuppliersController);
router.get("/search", deepSearchSuppliersController);
router.get("/:id", getSupplierByIdController);
router.get("/:id/items", getSupplierItemsController);
router.post("/", authorize("suppliers.create"), createSupplierController);
router.put("/:id", authorize("suppliers.update"), updateSupplierController);
router.delete("/:id", authorize("suppliers.delete"), deleteSupplierController);

export { router as suppliersRouter };
