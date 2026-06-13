import { z } from "zod";

export const createTeacherSchema = z.object({
  user_id: z.string().uuid("user_id must be a valid UUID"),
  employee_id: z.string().min(1, "Employee ID is required"),
  qualification: z.string().min(1, "Qualification is required"),
  specialization: z.string().optional(),
  experience_years: z.number().int().nonnegative().optional(),
  joining_date: z.string().min(1, "Joining date is required"),
  department: z.string().optional(),
  salary: z.number().nonnegative().optional(),
});

export const updateTeacherSchema = createTeacherSchema.partial();

export const assignSubjectSchema = z.object({
  subject_id: z.string().uuid("subject_id must be a valid UUID"),
  class_id: z.string().uuid("class_id must be a valid UUID").optional(),
});

export const addLeaveSchema = z.object({
  leave_type: z.string().min(1, "Leave type is required"),
  from_date: z.string().min(1, "From date is required"),
  to_date: z.string().min(1, "To date is required"),
  reason: z.string().min(1, "Reason is required"),
});

export const leaveActionSchema = z.object({
  status: z.enum(["approved", "rejected"], {
    errorMap: () => ({ message: "Status must be approved or rejected" }),
  }),
});

export type CreateTeacherInput = z.infer<typeof createTeacherSchema>;
export type UpdateTeacherInput = z.infer<typeof updateTeacherSchema>;
export type AssignSubjectInput = z.infer<typeof assignSubjectSchema>;
export type AddLeaveInput = z.infer<typeof addLeaveSchema>;
export type LeaveActionInput = z.infer<typeof leaveActionSchema>;
