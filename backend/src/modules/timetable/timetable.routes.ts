import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import {
  createTimetableEntrySchema,
  updateTimetableEntrySchema,
  createPeriodSchema,
  addSubstitutionSchema,
  autoGenerateSchema,
} from "./timetable.validation";
import * as controller from "./timetable.controller";

const router = Router();

// ── Master timetable ─────────────────────────────────────────────────────────
router.get(
  "/",
  authenticate,
  authorize("admin"),
  controller.getMasterTimetable
);

// ── Class timetable ───────────────────────────────────────────────────────────
router.get(
  "/class/:classId",
  authenticate,
  authorize("admin", "teacher", "student"),
  controller.getClassTimetable
);

// ── Teacher timetable ─────────────────────────────────────────────────────────
router.get(
  "/teacher/:id",
  authenticate,
  authorize("admin", "teacher"),
  controller.getTeacherTimetable
);

// ── Periods ───────────────────────────────────────────────────────────────────
router.get(
  "/periods",
  authenticate,
  authorize("admin"),
  controller.listPeriods
);

router.post(
  "/periods",
  authenticate,
  authorize("admin"),
  validate(createPeriodSchema),
  controller.createPeriod
);

// ── Auto-generate ─────────────────────────────────────────────────────────────
router.post(
  "/generate",
  authenticate,
  authorize("admin"),
  validate(autoGenerateSchema),
  controller.autoGenerateTimetable
);

// ── Substitutions ─────────────────────────────────────────────────────────────
router.post(
  "/substitution",
  authenticate,
  authorize("admin"),
  validate(addSubstitutionSchema),
  controller.addSubstitution
);

router.get(
  "/substitutions",
  authenticate,
  authorize("admin", "teacher"),
  controller.listTodaySubstitutions
);

// ── Create entry ──────────────────────────────────────────────────────────────
router.post(
  "/",
  authenticate,
  authorize("admin"),
  validate(createTimetableEntrySchema),
  controller.createTimetableEntry
);

// ── Entry CRUD ────────────────────────────────────────────────────────────────
router.put(
  "/:id",
  authenticate,
  authorize("admin"),
  validate(updateTimetableEntrySchema),
  controller.updateTimetableEntry
);

router.delete(
  "/:id",
  authenticate,
  authorize("admin"),
  controller.deleteTimetableEntry
);

export default router;
