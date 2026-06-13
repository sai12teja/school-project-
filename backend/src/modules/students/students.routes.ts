import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { upload } from "../../middleware/upload.middleware";
import {
  createStudentSchema,
  updateStudentSchema,
  addGuardianSchema,
  promoteSchema,
} from "./students.validation";
import * as controller from "./students.controller";

const router = Router();

// NOTE: /export must come before /:id to avoid route conflict
router.get(
  "/export",
  authenticate,
  authorize("admin"),
  controller.exportStudents
);

router.get(
  "/",
  authenticate,
  authorize("admin", "teacher"),
  controller.listStudents
);

router.post(
  "/",
  authenticate,
  authorize("admin"),
  validate(createStudentSchema),
  controller.createStudent
);

router.get(
  "/:id",
  authenticate,
  authorize("admin", "teacher", "parent"),
  controller.getStudentById
);

router.put(
  "/:id",
  authenticate,
  authorize("admin"),
  validate(updateStudentSchema),
  controller.updateStudent
);

router.delete(
  "/:id",
  authenticate,
  authorize("admin"),
  controller.deleteStudent
);

router.get(
  "/:id/academic",
  authenticate,
  authorize("admin", "teacher", "student"),
  controller.getAcademicHistory
);

router.get(
  "/:id/documents",
  authenticate,
  authorize("admin", "student"),
  controller.listDocuments
);

router.post(
  "/:id/documents",
  authenticate,
  authorize("admin"),
  upload.single("document"),
  controller.uploadDocument
);

router.post(
  "/:id/promote",
  authenticate,
  authorize("admin"),
  validate(promoteSchema),
  controller.promoteStudent
);

router.get(
  "/:id/guardians",
  authenticate,
  authorize("admin", "teacher"),
  controller.getGuardians
);

router.post(
  "/:id/guardians",
  authenticate,
  authorize("admin"),
  validate(addGuardianSchema),
  controller.addGuardian
);

router.get(
  "/:id/id-card",
  authenticate,
  authorize("admin"),
  controller.generateIdCard
);

export default router;
