import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import {
  createMentorSchema,
  updateMentorSchema,
  assignStudentSchema,
  createSessionSchema,
  updateSessionSchema,
} from "./mentors.validation";
import * as controller from "./mentors.controller";

const router = Router();

router.get("/", authenticate, authorize("admin"), controller.listMentors);
router.post(
  "/",
  authenticate,
  authorize("admin"),
  validate(createMentorSchema),
  controller.createMentor
);

router.get("/:id", authenticate, authorize("admin", "mentor"), controller.getMentorById);
router.put(
  "/:id",
  authenticate,
  authorize("admin"),
  validate(updateMentorSchema),
  controller.updateMentor
);
router.delete("/:id", authenticate, authorize("admin"), controller.deleteMentor);

router.get(
  "/:id/students",
  authenticate,
  authorize("admin", "mentor"),
  controller.getMentorStudents
);
router.post(
  "/:id/students",
  authenticate,
  authorize("admin"),
  validate(assignStudentSchema),
  controller.assignStudent
);
router.delete(
  "/:id/students/:studentId",
  authenticate,
  authorize("admin"),
  controller.removeStudent
);

router.get(
  "/:id/sessions",
  authenticate,
  authorize("admin", "mentor"),
  controller.getMentorSessions
);
router.post(
  "/:id/sessions",
  authenticate,
  authorize("admin", "mentor"),
  validate(createSessionSchema),
  controller.createSession
);
router.put(
  "/:id/sessions/:sessionId",
  authenticate,
  authorize("admin", "mentor"),
  validate(updateSessionSchema),
  controller.updateSession
);

router.get(
  "/:id/reports",
  authenticate,
  authorize("admin"),
  controller.getMentorReports
);

export default router;
