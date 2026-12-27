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
        'Price must be a number with at most 2 decimal places, like 350 or 350.50'
      )
      .pipe(
        z.string()
          .refine((val) => parseFloat(val) > 0, 'Price must be greater than zero')
          .refine((val) => parseFloat(val) <= 50000, 'Price must not exceed 50,000 ETB')
      ),

    departureTime: z
      .string()
      .trim()
      .regex(
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/,
        'Departure time must be a local datetime with no timezone (e.g. 2026-12-25T08:00 or 2026-12-25T08:00:00)'
      )
      .pipe(z.iso.datetime({ local: true, message: 'Departure time is not a valid calendar date and time (e.g. month 13 or day 32 does not exist)' }))
      .transform(parseAddisLocal),
  })
  .refine((data) => data.originStationId.toLowerCase() !== data.destinationStationId.toLowerCase(), {
    message: 'Origin and destination must be different',
    path: ['destinationStationId'],
  });

export const searchTripsSchema = z
  .object({
    originStationId: z.uuid().optional(),
    destinationStationId: z.uuid().optional(),
    date: z.iso.date().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .refine(
    (date) =>
      !date.originStationId ||
      !date.destinationStationId ||
      date.originStationId.toLowerCase() !== date.destinationStationId.toLowerCase(),
    {
      message: 'Origin and destination must be different',
      path: ['destinationStationId'],
    }
  );

  export const getTripSeatsParamsSchema = z.object({
    tripId: z.uuid(),
  });

export type CreateTripBody = z.infer<typeof createTripSchema>;
export type SearchTripsQuery = z.infer<typeof searchTripsSchema>;
export type TripIdParams = z.infer<typeof getTripSeatsParamsSchema>;
