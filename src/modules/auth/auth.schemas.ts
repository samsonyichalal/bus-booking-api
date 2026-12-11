import * as z from "zod";

export const registerSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(255)
    .pipe(z.email()),

  password: z.string().min(15).max(128),
});

export type RegisterBody = z.infer<typeof registerSchema>;
