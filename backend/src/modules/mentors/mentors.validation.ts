import { z } from "zod";

export const createMentorSchema = z.object({
  user_id: z.string().uuid("user_id must be a valid UUID"),
  specialization: z.string().optional(),
  bio: z.string().optional(),
});

export const updateMentorSchema = createMentorSchema.partial();

export const assignStudentSchema = z.object({
  student_id: z.string().uuid("student_id must be a valid UUID"),
});

export const createSessionSchema = z.object({
  student_id: z.string().uuid("student_id must be a valid UUID"),
  session_date: z.string().min(1, "Session date is required"),
  duration_min: z.number().int().positive("Duration must be a positive integer"),
  topic: z.string().min(1, "Topic is required"),
  notes: z.string().optional(),
  action_items: z.array(z.string()).optional(),
  next_date: z.string().optional(),
});

export const updateSessionSchema = createSessionSchema.partial();

export type CreateMentorInput = z.infer<typeof createMentorSchema>;
export type UpdateMentorInput = z.infer<typeof updateMentorSchema>;
export type AssignStudentInput = z.infer<typeof assignStudentSchema>;
export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type UpdateSessionInput = z.infer<typeof updateSessionSchema>;
