import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { upload } from "../../middleware/upload.middleware";
import {
  sendNotificationSchema,
  createAnnouncementSchema,
  updateAnnouncementSchema,
  issueCircularSchema,
  bulkSMSSchema,
  bulkEmailSchema,
} from "./notifications.validation";
import * as controller from "./notifications.controller";

const router = Router();

// ── User notifications ────────────────────────────────────────────────────────
router.get(
  "/",
  authenticate,
  controller.getUserNotifications
);

router.put(
  "/:id/read",
  authenticate,
  controller.markRead
);

router.put(
  "/read-all",
  authenticate,
  controller.markAllRead
);

// ── Send notification ─────────────────────────────────────────────────────────
router.post(
  "/send",
  authenticate,
  authorize("admin"),
  validate(sendNotificationSchema),
  controller.sendNotification
);

// ── Announcements ─────────────────────────────────────────────────────────────
router.get(
  "/announcements",
  authenticate,
  controller.listAnnouncements
);

router.post(
  "/announcements",
  authenticate,
  authorize("admin"),
  validate(createAnnouncementSchema),
  controller.createAnnouncement
);

router.put(
  "/announcements/:id",
  authenticate,
  authorize("admin"),
  validate(updateAnnouncementSchema),
  controller.updateAnnouncement
);

router.delete(
  "/announcements/:id",
  authenticate,
  authorize("admin"),
  controller.deleteAnnouncement
);

// ── Circulars ─────────────────────────────────────────────────────────────────
router.get(
  "/circulars",
  authenticate,
  controller.listCirculars
);

router.post(
  "/circulars",
  authenticate,
  authorize("admin"),
  upload.single("pdf"),
  validate(issueCircularSchema),
  controller.issueCircular
);

// ── Bulk messaging ────────────────────────────────────────────────────────────
router.post(
  "/bulk-sms",
  authenticate,
  authorize("admin"),
  validate(bulkSMSSchema),
  controller.sendBulkSMS
);

router.post(
  "/bulk-email",
  authenticate,
  authorize("admin"),
  validate(bulkEmailSchema),
  controller.sendBulkEmail
);

export default router;
