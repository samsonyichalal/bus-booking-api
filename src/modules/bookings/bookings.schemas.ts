import * as z from 'zod';

export const createBookingSchema = z.object({
    tripId: z.uuid(),

    seatNumber: z
    .number()
    .int()
    .min(1, "Seat number must be at least 1")
    .max(100, "Seat number cannot exceed 100")
});

export const getBookingsQuerySchema = z.object({
    view: z.enum(["active", "history"]).default("active"),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    offset: z.coerce.number().int().min(0).default(0),
});

export const bookingIdParamsSchema = z.object({
  bookingId: z.uuid(),
});

export type CreateBookingBody = z.infer<typeof createBookingSchema>;
export type GetBookingsQuery = z.infer<typeof getBookingsQuerySchema>;
export type BookingIdParams = z.infer<typeof bookingIdParamsSchema>;