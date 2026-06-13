import { z } from "zod";

export const createTimetableEntrySchema = z.object({
  class_id: z.string().uuid(),
  subject_id: z.string().uuid(),
  teacher_id: z.string().uuid(),
  period_id: z.string().uuid(),
  day: z.enum([
    "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
  ]),
  room: z.string().max(50).optional(),
});

export const updateTimetableEntrySchema = createTimetableEntrySchema.partial();

export const createPeriodSchema = z.object({
  name: z.string().min(1).max(50),
  start_time: z.string().min(1),
  end_time: z.string().min(1),
  order_num: z.number().int().min(1),
});

export const addSubstitutionSchema = z.object({
  timetable_id: z.string().uuid(),
  original_teacher_id: z.string().uuid(),
  substitute_teacher_id: z.string().uuid(),
  date: z.string().min(1),
  reason: z.string().optional(),
});

export const autoGenerateSchema = z.object({
  class_ids: z.array(z.string().uuid()).min(1),
  academic_year_id: z.string().uuid(),
});

export type CreateTimetableEntryInput = z.infer<typeof createTimetableEntrySchema>;
export type UpdateTimetableEntryInput = z.infer<typeof updateTimetableEntrySchema>;
export type CreatePeriodInput = z.infer<typeof createPeriodSchema>;
export type AddSubstitutionInput = z.infer<typeof addSubstitutionSchema>;
export type AutoGenerateInput = z.infer<typeof autoGenerateSchema>;
