import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { upload } from "../../middleware/upload.middleware";
import {
  createAssignmentSchema,
  updateAssignmentSchema,
  submitAssignmentSchema,
  gradeSubmissionSchema,
} from "./assignments.validation";
import * as controller from "./assignments.controller";

const router = Router();

// ── List / Create ─────────────────────────────────────────────────────────────
router.get(
  "/",
  authenticate,
  authorize("admin", "teacher", "student"),
  controller.listAssignments
);

router.post(
  "/",
  authenticate,
  authorize("admin", "teacher"),
  validate(createAssignmentSchema),
  controller.createAssignment
);

// ── Student assignments ───────────────────────────────────────────────────────
router.get(
  "/student/:studentId",
  authenticate,
  authorize("admin", "teacher", "student"),
  controller.getStudentAssignments
);

// ── Grade submission (must be before /:id routes) ─────────────────────────────
router.put(
  "/submissions/:submissionId/grade",
  authenticate,
  authorize("admin", "teacher"),
  validate(gradeSubmissionSchema),
  controller.gradeSubmission
);

// ── Single assignment ─────────────────────────────────────────────────────────
router.get(
  "/:id",
  authenticate,
  authorize("admin", "teacher", "student"),
  controller.getAssignmentById
);

router.put(
  "/:id",
  authenticate,
  authorize("admin", "teacher"),
  validate(updateAssignmentSchema),
  controller.updateAssignment
);

router.delete(
  "/:id",
  authenticate,
  authorize("admin", "teacher"),
  controller.deleteAssignment
);

// ── Submissions ───────────────────────────────────────────────────────────────
router.post(
  "/:id/submit",
  authenticate,
  authorize("student"),
  upload.single("file"),
  validate(submitAssignmentSchema),
  controller.submitAssignment
);

router.get(
  "/:id/submissions",
  authenticate,
  authorize("admin", "teacher"),
  controller.listSubmissions
);

export default router;
