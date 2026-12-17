import * as z from 'zod';

export const createBusSchema = z.object({
  plateNumber: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, 'Plate number is required')
    .max(100, 'Plate number must not exceed 100 characters'),

  seatCapacity: z
  .number()
  .int()
  .min(1, 'Seat capacity must be at least 1')
  .max(100, 'Seat capacity cannot exceed 100')
});

export type CreateBusBody = z.infer<typeof createBusSchema>;
