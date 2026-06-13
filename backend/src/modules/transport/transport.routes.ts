import { Router } from "express";
import { authenticate, authorize } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import {
  createBusSchema,
  updateBusSchema,
  createRouteSchema,
  updateRouteSchema,
  assignStudentSchema,
  markTransportAttendanceSchema,
  trackingUpdateSchema,
} from "./transport.validation";
import * as controller from "./transport.controller";

const router = Router();

// ── Buses ─────────────────────────────────────────────────────────────────────
router.get(
  "/buses",
  authenticate,
  authorize("admin", "driver", "parent", "student"),
  controller.listBuses
);

router.post(
  "/buses",
  authenticate,
  authorize("admin"),
  validate(createBusSchema),
  controller.registerBus
);

// ── Tracking ──────────────────────────────────────────────────────────────────
router.get(
  "/buses/:busId/location",
  authenticate,
  authorize("admin", "driver", "parent", "student"),
  controller.getBusLocation
);

router.post(
  "/tracking",
  authenticate,
  authorize("admin", "driver"),
  validate(trackingUpdateSchema),
  controller.updateBusTracking
);

// ── Routes ────────────────────────────────────────────────────────────────────
router.get(
  "/routes",
  authenticate,
  authorize("admin", "driver", "parent", "student"),
  controller.listRoutes
);

router.post(
  "/routes",
  authenticate,
  authorize("admin"),
  validate(createRouteSchema),
  controller.createRoute
);

router.put(
  "/routes/:id",
  authenticate,
  authorize("admin"),
  validate(updateRouteSchema),
  controller.updateRoute
);

// ── Assignments ───────────────────────────────────────────────────────────────
router.get(
  "/assignments",
  authenticate,
  authorize("admin", "driver"),
  controller.listTransportAssignments
);

router.post(
  "/assignments",
  authenticate,
  authorize("admin"),
  validate(assignStudentSchema),
  controller.assignStudent
);

// ── Attendance ────────────────────────────────────────────────────────────────
router.get(
  "/attendance/:routeId",
  authenticate,
  authorize("admin", "driver"),
  controller.getTransportAttendance
);

router.post(
  "/attendance",
  authenticate,
  authorize("admin", "driver"),
  validate(markTransportAttendanceSchema),
  controller.markTransportAttendance
);

export default router;
