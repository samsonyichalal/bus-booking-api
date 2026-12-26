import type { Request, Response } from 'express';
import {
    createBookingService,
    getMyBookingsService,
    getAllBookingsService,
    cancelBookingService,
} from './bookings.service.js';
import type {
    CreateBookingBody,
    BookingIdParams,
} from './bookings.schemas.js'

import { getBookingsQuerySchema } from './bookings.schemas.js';

export const createBooking = async (
    req: Request<unknown, unknown, CreateBookingBody>,
    res: Response
): Promise<void> => {
    const booking = await createBookingService(req.auth.sub, req.body);

    res.status(201).json(booking)
};

export const myBookings = async (
    req: Request,
    res: Response
): Promise<void> => {
    const query = getBookingsQuerySchema.parse(req.query)
    const bookings = await getMyBookingsService(req.auth.sub, query);

    res.status(200).json({ items: bookings})
};

export const allBookings = async (
    req: Request,
    res: Response,
): Promise<void> => {
    const query = getBookingsQuerySchema.parse(req.query)
    const bookings = await getAllBookingsService(query);

    res.status(200).json({ items: bookings });
};

export const cancelBooking = async (req: Request<BookingIdParams>, res: Response): Promise<void> => {
    const cancelledBooking = await cancelBookingService(req.auth.sub, req.params.bookingId);

    res.status(200).json(cancelledBooking);
};