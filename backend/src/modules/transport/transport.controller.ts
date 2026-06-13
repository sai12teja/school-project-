import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware";
import { sendError } from "../../lib/response";
import * as service from "./transport.service";

const handle = async (
  res: Response,
  fn: () => Promise<unknown>,
  msg = "OK",
  status = 200
) => {
  try {
    const data = await fn();
    return res.status(status).json({ success: true, data, message: msg });
  } catch (err: any) {
    return sendError(res, err.message ?? "Error", err.code ?? "ERROR", err.status ?? 500);
  }
};

// ── Buses ─────────────────────────────────────────────────────────────────────
export const listBuses = (req: AuthRequest, res: Response) => {
  const { status } = req.query as Record<string, string>;
  return handle(res, () => service.listBuses({ status }));
};

export const registerBus = (req: AuthRequest, res: Response) =>
  handle(res, () => service.registerBus(req.body), "Bus registered", 201);

// ── Routes ────────────────────────────────────────────────────────────────────
export const listRoutes = (req: AuthRequest, res: Response) => {
  const { bus_id } = req.query as Record<string, string>;
  return handle(res, () => service.listRoutes({ bus_id }));
};

export const createRoute = (req: AuthRequest, res: Response) =>
  handle(res, () => service.createRoute(req.body), "Route created", 201);

export const updateRoute = (req: AuthRequest, res: Response) =>
  handle(res, () => service.updateRoute(req.params.id, req.body));

// ── Assignments ───────────────────────────────────────────────────────────────
export const listTransportAssignments = (req: AuthRequest, res: Response) => {
  const { route_id } = req.query as Record<string, string>;
  return handle(res, () => service.listTransportAssignments({ route_id }));
};

export const assignStudent = (req: AuthRequest, res: Response) =>
  handle(res, () => service.assignStudent(req.body), "Student assigned", 201);

// ── Tracking ──────────────────────────────────────────────────────────────────
export const getBusLocation = (req: AuthRequest, res: Response) =>
  handle(res, () => service.getBusLocation(req.params.busId));

export const updateBusTracking = (req: AuthRequest, res: Response) => {
  const { bus_id, latitude, longitude, speed } = req.body;
  return handle(res, () => service.updateBusTracking(bus_id, latitude, longitude, speed));
};

// ── Attendance ────────────────────────────────────────────────────────────────
export const getTransportAttendance = (req: AuthRequest, res: Response) => {
  const { date } = req.query as Record<string, string>;
  return handle(res, () => service.getTransportAttendance(req.params.routeId, date));
};

export const markTransportAttendance = (req: AuthRequest, res: Response) => {
  const { route_id, date, records } = req.body;
  return handle(
    res,
    () => service.markTransportAttendance(route_id, date, records, req.user!.id),
    "Attendance marked"
  );
};
