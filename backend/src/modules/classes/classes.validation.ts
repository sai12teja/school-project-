import { z } from "zod";

export const createClassSchema = z.object({
  name: z.string().min(1),
  grade_level: z.number().int().min(1),
  academic_year_id: z.string().uuid(),
  class_teacher_id: z.string().uuid().optional(),
  capacity: z.number().int().min(1).optional(),
});

export const updateClassSchema = createClassSchema.partial();

export const createSectionSchema = z.object({
  name: z.string().min(1),
  capacity: z.number().int().min(1).optional(),
});

export const createSubjectSchema = z.object({
  name: z.string().min(1),
  code: z.string().min(1),
  description: z.string().optional(),
});

export const createAcademicYearSchema = z.object({
  name: z.string().min(1),
  start_date: z.string().min(1),
  end_date: z.string().min(1),
});

export const assignSubjectToClassSchema = z.object({
  subject_id: z.string().uuid(),
  teacher_id: z.string().uuid().optional(),
});

export type CreateClassInput = z.infer<typeof createClassSchema>;
export type UpdateClassInput = z.infer<typeof updateClassSchema>;
export type CreateSectionInput = z.infer<typeof createSectionSchema>;
export type CreateSubjectInput = z.infer<typeof createSubjectSchema>;
export type CreateAcademicYearInput = z.infer<typeof createAcademicYearSchema>;
export type AssignSubjectToClassInput = z.infer<typeof assignSubjectToClassSchema>;
