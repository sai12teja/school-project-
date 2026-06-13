import { z } from "zod";

export const createExamSchema = z.object({
  name: z.string().min(1),
  type: z.enum(["unit_test", "mid_term", "final", "internal", "external"]),
  academic_year_id: z.string().uuid(),
  class_ids: z.array(z.string().uuid()).min(1),
  start_date: z.string().min(1),
  end_date: z.string().min(1),
  max_marks: z.number().positive(),
  pass_marks: z.number().positive(),
  grade_scheme_id: z.string().uuid().optional(),
});

export const updateExamSchema = createExamSchema.partial();

export const setTimetableSchema = z.object({
  entries: z.array(
    z.object({
      subject_id: z.string().uuid(),
      class_id: z.string().uuid(),
      exam_date: z.string().min(1),
      start_time: z.string().min(1),
      end_time: z.string().min(1),
      venue: z.string().optional(),
    })
  ).min(1),
});

export const generateSeatingSchema = z.object({
  hall_capacity: z.number().int().positive().optional(),
});

export const enterMarksSchema = z.object({
  entries: z.array(
    z.object({
      student_id: z.string().uuid(),
      subject_id: z.string().uuid(),
      marks_obtained: z.number().min(0),
      remarks: z.string().optional(),
    })
  ).min(1),
});

export const updateMarkSchema = z.object({
  marks_obtained: z.number().min(0),
  remarks: z.string().optional(),
});

export const createGradeSchemeSchema = z.object({
  name: z.string().min(1),
  rules: z.array(
    z.object({
      min: z.number().min(0),
      max: z.number().max(100),
      grade: z.string().min(1),
      points: z.number().min(0),
    })
  ).min(1),
});

export type CreateExamInput = z.infer<typeof createExamSchema>;
export type UpdateExamInput = z.infer<typeof updateExamSchema>;
export type SetTimetableInput = z.infer<typeof setTimetableSchema>;
export type GenerateSeatingInput = z.infer<typeof generateSeatingSchema>;
export type EnterMarksInput = z.infer<typeof enterMarksSchema>;
export type UpdateMarkInput = z.infer<typeof updateMarkSchema>;
export type CreateGradeSchemeInput = z.infer<typeof createGradeSchemeSchema>;
