import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import {
  createClassSchema,
  updateClassSchema,
  createSectionSchema,
  createSubjectSchema,
  createAcademicYearSchema,
  assignSubjectToClassSchema,
} from "./classes.validation";
import * as controller from "./classes.controller";

const router = Router();

// Academic Years
router.get(
  "/academic-years",
  authenticate,
  authorize("admin"),
  controller.listAcademicYears
);

router.post(
  "/academic-years",
  authenticate,
  authorize("admin"),
  validate(createAcademicYearSchema),
  controller.createAcademicYear
);

router.patch(
  "/academic-years/:id/active",
  authenticate,
  authorize("admin"),
  controller.setActiveAcademicYear
);

// Subjects
router.get(
  "/subjects",
  authenticate,
  authorize("admin", "teacher"),
  controller.listAllSubjects
);

router.post(
  "/subjects",
  authenticate,
  authorize("admin"),
  validate(createSubjectSchema),
  controller.createSubject
);

// Classes
router.get(
  "/",
  authenticate,
  authorize("admin", "teacher"),
  controller.listClasses
);

router.post(
  "/",
  authenticate,
  authorize("admin"),
  validate(createClassSchema),
  controller.createClass
);

router.get(
  "/:id",
  authenticate,
  authorize("admin", "teacher"),
  controller.getClassById
);

router.put(
  "/:id",
  authenticate,
  authorize("admin"),
  validate(updateClassSchema),
  controller.updateClass
);

router.delete(
  "/:id",
  authenticate,
  authorize("admin"),
  controller.deleteClass
);

// Sections
router.get(
  "/:id/sections",
  authenticate,
  authorize("admin", "teacher"),
  controller.listSections
);

router.post(
  "/:id/sections",
  authenticate,
  authorize("admin"),
  validate(createSectionSchema),
  controller.addSection
);

// Class Subjects
router.get(
  "/:id/subjects",
  authenticate,
  authorize("admin", "teacher", "student"),
  controller.listClassSubjects
);

router.post(
  "/:id/subjects",
  authenticate,
  authorize("admin"),
  validate(assignSubjectToClassSchema),
  controller.assignSubjectToClass
);

export default router;
