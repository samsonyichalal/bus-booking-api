import * as z from 'zod';

export const citySchema = z
  .string()
  .trim()
  .min(1, 'City is required')
  .max(100, 'City must not exceed 100 characters');

export const createStationSchema = z.object({
  city: citySchema,
});

export const updateStationSchema = z.object({
  city: citySchema,
});

export const stationParamsSchema = z.object({
  stationId: z.uuid(),
});

export type createStationBody = z.infer<typeof createStationSchema>;

export type updateStationBody = z.infer<typeof updateStationSchema>;

export type stationParams = z.infer<typeof stationParamsSchema>;
