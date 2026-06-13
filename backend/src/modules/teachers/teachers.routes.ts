import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import {
  createTeacherSchema,
  updateTeacherSchema,
  assignSubjectSchema,
  addLeaveSchema,
} from "./teachers.validation";
import * as controller from "./teachers.controller";

const router = Router();

router.get("/", authenticate, authorize("admin"), controller.listTeachers);
router.post(
  "/",
  authenticate,
  authorize("admin"),
  validate(createTeacherSchema),
  controller.createTeacher
);

router.get("/:id", authenticate, authorize("admin", "teacher"), controller.getTeacherById);
router.put(
  "/:id",
  authenticate,
  authorize("admin"),
  validate(updateTeacherSchema),
  controller.updateTeacher
);
router.delete("/:id", authenticate, authorize("admin"), controller.deleteTeacher);

router.get(
  "/:id/subjects",
  authenticate,
  authorize("admin", "teacher"),
  controller.getTeacherSubjects
);
router.post(
  "/:id/subjects",
  authenticate,
  authorize("admin"),
  validate(assignSubjectSchema),
  controller.assignSubject
);
router.delete(
  "/:id/subjects/:sid",
  authenticate,
  authorize("admin"),
  controller.removeSubject
);

router.get(
  "/:id/timetable",
  authenticate,
  authorize("admin", "teacher"),
  controller.getTeacherTimetable
);

router.get(
  "/:id/leaves",
  authenticate,
  authorize("admin", "teacher"),
  controller.getTeacherLeaves
);

router.get(
  "/:id/performance",
  authenticate,
  authorize("admin"),
  controller.getTeacherPerformance
);

export default router;
