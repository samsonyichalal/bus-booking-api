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

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(255)
    .pipe(z.email()),

  password: z.string().min(1).max(128),
});

export type LoginBody = z.infer<typeof loginSchema>;