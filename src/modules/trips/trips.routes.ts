import { Router } from 'express';
import { requireAuth } from '../../middleware/require-auth.js';
import { requireRole } from '../../middleware/require-role.js';
import { validate } from '../../middleware/validate.js';

import { createTrip, searchTrips, getTripSeats } from './trips.controller.js';

import { createTripSchema, getTripSeatsParamsSchema } from './trips.schemas.js';

const tripsRouter = Router();

tripsRouter.post(
  '/',
  requireAuth,
  requireRole('admin'),
  validate({ body: createTripSchema }),
  createTrip
);

tripsRouter.get('/', searchTrips);

tripsRouter.get(
  '/:tripId/seats',
  validate({ params: getTripSeatsParamsSchema })
  ,getTripSeats)

export { tripsRouter };
