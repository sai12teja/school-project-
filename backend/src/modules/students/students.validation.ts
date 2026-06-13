import { z } from "zod";

export const createStudentSchema = z.object({
  roll_number: z.string().min(1, "Roll number is required"),
  admission_no: z.string().min(1, "Admission number is required"),
  class_id: z.string().uuid("class_id must be a valid UUID"),
  section_id: z.string().uuid("section_id must be a valid UUID").optional(),
  date_of_birth: z.string().min(1, "Date of birth is required"),
  gender: z.enum(["male", "female", "other"], {
    errorMap: () => ({ message: "Gender must be male, female, or other" }),
  }),
  blood_group: z.string().optional(),
  address: z
    .object({
      street: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      pincode: z.string().optional(),
      country: z.string().optional(),
    })
    .optional(),
  admission_date: z.string().min(1, "Admission date is required"),
});

export const updateStudentSchema = createStudentSchema.partial();

export const addGuardianSchema = z.object({
  name: z.string().min(1, "Guardian name is required"),
  relation: z.string().min(1, "Relation is required"),
  phone: z.string().min(1, "Phone is required"),
  email: z.string().email().optional(),
  occupation: z.string().optional(),
  is_primary: z.boolean().optional(),
});

export const promoteSchema = z.object({
  new_class_id: z.string().uuid("new_class_id must be a valid UUID"),
  academic_year: z.string().min(1, "Academic year is required"),
});

export type CreateStudentInput = z.infer<typeof createStudentSchema>;
export type UpdateStudentInput = z.infer<typeof updateStudentSchema>;
export type AddGuardianInput = z.infer<typeof addGuardianSchema>;
export type PromoteInput = z.infer<typeof promoteSchema>;
