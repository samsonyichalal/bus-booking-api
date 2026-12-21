import * as z from 'zod';
import { parseAddisLocal } from '../../lib/addis-time.js';

export const createTripSchema = z
  .object({
    busId: z.uuid(),
    originStationId: z.uuid(),
    destinationStationId: z.uuid(),

    price: z
      .string()
      .trim()
      .regex(
        /^(0|[1-9]\d{0,9})(\.\d{1,2})?$/,
        'Price must have at most 2 decimal places'
      )
      .refine((val) => parseFloat(val) > 0, 'Price must be greater than zero'),

    departureTime: z
    .iso.datetime({ local: true })
    .transform(parseAddisLocal),
  })
  .refine((date) => date.originStationId !== date.destinationStationId, {
    message: 'Origin and destination must be different',
    path: ['destinationStationId'],
  });

export const searchTripsSchema = z
  .object({
    originStationId: z.uuid().optional(),
    destinationStationId: z.uuid().optional(),
    date: z.iso.date().optional(),
    limit: z.coerce.number().min(1).max(100).default(20),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .refine(
    (date) =>
      !date.originStationId ||
      !date.destinationStationId ||
      date.originStationId !== date.destinationStationId,
    {
      message: 'Origin and destination must be different',
      path: ['destinationStationId'],
    }
  );

export type CreateTripBody = z.infer<typeof createTripSchema>;
export type SearchTripsQuery = z.infer<typeof searchTripsSchema>;
