import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import {
  markAttendanceSchema,
  updateAttendanceSchema,
  leaveRequestSchema,
  leaveActionSchema,
  qrMarkSchema,
} from "./attendance.validation";
import * as controller from "./attendance.controller";

const router = Router();

router.post(
  "/mark",
  authenticate,
  authorize("teacher"),
  validate(markAttendanceSchema),
  controller.markAttendance
);

router.get(
  "/",
  authenticate,
  authorize("admin", "teacher"),
  controller.listAttendance
);

router.get(
  "/student/:id",
  authenticate,
  authorize("admin", "teacher", "student", "parent"),
  controller.getStudentAttendance
);

router.put(
  "/:id",
  authenticate,
  authorize("admin", "teacher"),
  validate(updateAttendanceSchema),
  controller.updateAttendance
);

router.get(
  "/class/:classId",
  authenticate,
  authorize("admin", "teacher"),
  controller.getDailySheet
);

router.get(
  "/summary/:id",
  authenticate,
  authorize("admin", "teacher", "student"),
  controller.getAttendanceSummary
);

router.post(
  "/bulk-upload",
  authenticate,
  authorize("admin"),
  controller.bulkUpload
);

router.get(
  "/report",
  authenticate,
  authorize("admin", "teacher"),
  controller.getAttendanceReport
);

router.post(
  "/leave-request",
  authenticate,
  authorize("student", "teacher"),
  validate(leaveRequestSchema),
  controller.createLeaveRequest
);

router.get(
  "/leave-requests",
  authenticate,
  authorize("admin", "teacher"),
  controller.listLeaveRequests
);

router.patch(
  "/leave-requests/:id/approve",
  authenticate,
  authorize("admin", "teacher"),
  validate(leaveActionSchema),
  controller.approveLeaveRequest
);

router.post(
  "/qr-mark",
  authenticate,
  authorize("student"),
  validate(qrMarkSchema),
  controller.markQRAttendance
);

router.get(
  "/monthly-report",
  authenticate,
  authorize("admin"),
  controller.getMonthlyReport
);

export default router;
