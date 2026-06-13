import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import {
  createExamSchema,
  updateExamSchema,
  setTimetableSchema,
  generateSeatingSchema,
  enterMarksSchema,
  updateMarkSchema,
  createGradeSchemeSchema,
} from "./exams.validation";
import * as controller from "./exams.controller";

const router = Router();

// ── Grade Schemes ──────────────────────────────────────────────────────────────
router.get(
  "/grade-schemes",
  authenticate,
  authorize("admin", "teacher"),
  controller.listGradeSchemes
);

router.post(
  "/grade-schemes",
  authenticate,
  authorize("admin"),
  validate(createGradeSchemeSchema),
  controller.createGradeScheme
);

// ── Results ────────────────────────────────────────────────────────────────────
router.get(
  "/results/student/:studentId",
  authenticate,
  authorize("admin", "teacher", "student", "parent"),
  controller.getStudentResults
);

router.get(
  "/results/class/:classId",
  authenticate,
  authorize("admin", "teacher"),
  controller.getClassResults
);

router.get(
  "/results/report-card/:resultId",
  authenticate,
  authorize("admin", "teacher", "student", "parent"),
  controller.getResultReportCard
);

// ── Exams ──────────────────────────────────────────────────────────────────────
router.get(
  "/",
  authenticate,
  authorize("admin", "teacher"),
  controller.listExams
);

router.post(
  "/",
  authenticate,
  authorize("admin"),
  validate(createExamSchema),
  controller.createExam
);

router.get(
  "/:id",
  authenticate,
  authorize("admin", "teacher"),
  controller.getExamById
);

router.put(
  "/:id",
  authenticate,
  authorize("admin"),
  validate(updateExamSchema),
  controller.updateExam
);

router.delete(
  "/:id",
  authenticate,
  authorize("admin"),
  controller.deleteExam
);

// ── Timetable ──────────────────────────────────────────────────────────────────
router.get(
  "/:id/timetable",
  authenticate,
  authorize("admin", "teacher", "student"),
  controller.getExamTimetable
);

router.post(
  "/:id/timetable",
  authenticate,
  authorize("admin"),
  validate(setTimetableSchema),
  controller.setExamTimetable
);

// ── Seating ────────────────────────────────────────────────────────────────────
router.get(
  "/:id/seating",
  authenticate,
  authorize("admin", "teacher"),
  controller.getSeating
);

router.post(
  "/:id/seating/generate",
  authenticate,
  authorize("admin"),
  validate(generateSeatingSchema),
  controller.generateSeating
);

// ── Marks ──────────────────────────────────────────────────────────────────────
router.post(
  "/:id/marks",
  authenticate,
  authorize("admin", "teacher"),
  validate(enterMarksSchema),
  controller.enterMarks
);

router.get(
  "/:id/marks",
  authenticate,
  authorize("admin", "teacher"),
  controller.getMarks
);

router.put(
  "/:id/marks/:markId",
  authenticate,
  authorize("admin", "teacher"),
  validate(updateMarkSchema),
  controller.updateMark
);

// ── Compute Results ────────────────────────────────────────────────────────────
router.post(
  "/:id/compute-results",
  authenticate,
  authorize("admin"),
  controller.computeResults
);

export default router;
