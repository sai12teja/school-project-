import { z } from "zod";

export const markAttendanceSchema = z.object({
  class_id: z.string().uuid(),
  date: z.string().min(1),
  records: z.array(
    z.object({
      student_id: z.string().uuid(),
      status: z.enum(["present", "absent", "late", "od", "leave"]),
      remarks: z.string().optional(),
      check_in: z.string().optional(),
      check_out: z.string().optional(),
    })
  ).min(1),
});

export const updateAttendanceSchema = z.object({
  status: z.enum(["present", "absent", "late", "od", "leave"]).optional(),
  remarks: z.string().optional(),
  check_in: z.string().optional(),
  check_out: z.string().optional(),
});

export const leaveRequestSchema = z.object({
  from_date: z.string().min(1),
  to_date: z.string().min(1),
  reason: z.string().min(1),
  requester_type: z.enum(["student", "teacher"]),
});

export const leaveActionSchema = z.object({
  status: z.enum(["approved", "rejected"]),
});

export const qrMarkSchema = z.object({
  class_id: z.string().uuid(),
  date: z.string().min(1),
  student_id: z.string().uuid(),
});

export type MarkAttendanceInput = z.infer<typeof markAttendanceSchema>;
export type UpdateAttendanceInput = z.infer<typeof updateAttendanceSchema>;
export type LeaveRequestInput = z.infer<typeof leaveRequestSchema>;
export type LeaveActionInput = z.infer<typeof leaveActionSchema>;
export type QrMarkInput = z.infer<typeof qrMarkSchema>;
