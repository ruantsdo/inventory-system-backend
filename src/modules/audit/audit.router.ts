import { authorize } from "@/shared/middleware/authorize";
import { Router } from "express";
import { authenticate } from "../../shared/middleware/authenticate";
import {
  getAuditsController,
  getDetailAuditEventController,
} from "./audit.controller";

const router = Router();
router.use(authenticate, authorize("audit.view"));

router.get("/", getAuditsController);
router.get("/action", getAuditsController);
router.get("/category", getAuditsController);
router.get("/severity", getAuditsController);
router.get("/detail", getDetailAuditEventController);

export { router as auditRouter };
