import { Router } from 'express';
import { requireAuth } from '../../middleware/require-auth.js';
import {
    allBookings,
    createBooking,
    myBookings,
    cancelBooking,
} from './bookings.controller.js';
import { validate } from '../../middleware/validate.js';
import {
    createBookingSchema,
    bookingIdParamsSchema,
} from './bookings.schemas.js';
import { requireRole } from '../../middleware/require-role.js';

const bookingsRouter = Router();

bookingsRouter.post(
    '/',
    requireAuth,
    validate({ body: createBookingSchema}),
    createBooking,
);

bookingsRouter.get(
    '/',
    requireAuth,
    myBookings,
);

bookingsRouter.get(
    '/admin',
    requireAuth,
    requireRole('admin'),
    allBookings,
);

bookingsRouter.post(
    '/:bookingId/cancel',
    requireAuth,
    validate({ params: bookingIdParamsSchema }),
    cancelBooking,
);

export { bookingsRouter };