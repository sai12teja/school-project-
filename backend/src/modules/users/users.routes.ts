import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { upload } from "../../middleware/upload.middleware";
import {
  createUserSchema,
  updateUserSchema,
  changeRoleSchema,
  changeStatusSchema,
} from "./users.validation";
import * as controller from "./users.controller";

const router = Router();

// NOTE: /roles must come before /:id to avoid route conflict
router.get("/roles", authenticate, authorize("admin"), controller.getRoles);

router.get("/", authenticate, authorize("admin"), controller.listUsers);
router.post(
  "/",
  authenticate,
  authorize("admin"),
  validate(createUserSchema),
  controller.createUser
);

router.get("/:id", authenticate, authorize("admin"), controller.getUserById);
router.put(
  "/:id",
  authenticate,
  authorize("admin", "self"),
  validate(updateUserSchema),
  controller.updateUser
);
router.delete("/:id", authenticate, authorize("admin"), controller.deleteUser);

router.patch(
  "/:id/status",
  authenticate,
  authorize("admin"),
  validate(changeStatusSchema),
  controller.changeStatus
);

router.post(
  "/:id/avatar",
  authenticate,
  upload.single("avatar"),
  controller.uploadAvatar
);

router.put(
  "/:id/role",
  authenticate,
  authorize("admin"),
  validate(changeRoleSchema),
  controller.changeRole
);

export default router;
