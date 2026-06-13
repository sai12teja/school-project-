import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import * as controller from "./reports.controller";

const router = Router();

router.get(
  "/dashboard",
  authenticate,
  authorize("admin"),
  controller.getDashboardKPIs
);

router.get(
  "/academic-performance",
  authenticate,
  authorize("admin", "teacher"),
  controller.getAcademicPerformance
);

router.get(
  "/attendance-overview",
  authenticate,
  authorize("admin"),
  controller.getAttendanceOverview
);

router.get(
  "/financial-summary",
  authenticate,
  authorize("admin", "finance"),
  controller.getFinancialSummary
);

router.get(
  "/enrollment-trends",
  authenticate,
  authorize("admin"),
  controller.getEnrollmentTrends
);

router.get(
  "/teacher-performance",
  authenticate,
  authorize("admin"),
  controller.getTeacherPerformance
);

router.post(
  "/custom",
  authenticate,
  authorize("admin"),
  controller.generateCustomReport
);

router.get(
  "/export/:type",
  authenticate,
  authorize("admin", "finance"),
  controller.exportReport
);

export default router;
