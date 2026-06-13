import { z } from "zod";

export const createBusSchema = z.object({
  registration_no: z.string().min(1).max(20),
  model: z.string().max(100).optional(),
  capacity: z.number().int().min(1),
  driver_id: z.string().uuid().optional(),
  gps_device_id: z.string().max(100).optional(),
});

export const updateBusSchema = createBusSchema.partial().extend({
  status: z.enum(["active", "inactive", "maintenance"]).optional(),
});

export const createRouteSchema = z.object({
  name: z.string().min(1).max(100),
  bus_id: z.string().uuid().optional(),
  stops: z.string().min(1),
  start_time: z.string().optional(),
  end_time: z.string().optional(),
});

export const updateRouteSchema = createRouteSchema.partial();

export const assignStudentSchema = z.object({
  student_id: z.string().uuid(),
  route_id: z.string().uuid(),
  pickup_stop: z.string().max(100).optional(),
  drop_stop: z.string().max(100).optional(),
});

export const markTransportAttendanceSchema = z.object({
  route_id: z.string().uuid(),
  date: z.string().min(1),
  records: z
    .array(
      z.object({
        student_id: z.string().uuid(),
        boarded: z.boolean(),
      })
    )
    .min(1),
});

export const trackingUpdateSchema = z.object({
  bus_id: z.string().uuid(),
  latitude: z.number(),
  longitude: z.number(),
  speed: z.number().optional(),
});

export type CreateBusInput = z.infer<typeof createBusSchema>;
export type UpdateBusInput = z.infer<typeof updateBusSchema>;
export type CreateRouteInput = z.infer<typeof createRouteSchema>;
export type UpdateRouteInput = z.infer<typeof updateRouteSchema>;
export type AssignStudentInput = z.infer<typeof assignStudentSchema>;
export type MarkTransportAttendanceInput = z.infer<typeof markTransportAttendanceSchema>;
export type TrackingUpdateInput = z.infer<typeof trackingUpdateSchema>;
