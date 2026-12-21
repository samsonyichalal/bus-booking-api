import type { Request, Response } from 'express';
import { createTripService, searchTripsService } from './trips.service.js';
import type { CreateTripBody } from './trips.schemas.js';
import { searchTripsSchema } from './trips.schemas.js';

export const createTrip = async (
  req: Request<unknown, unknown, CreateTripBody>,
  res: Response
): Promise<void> => {
  const trip = await createTripService(req.body);

  res.status(201).json(trip);
};

export const searchTrips = async (
  req: Request,
  res: Response
): Promise<void> => {
  const query = searchTripsSchema.parse(req.query);
  const trips = await searchTripsService(query);

  res.status(200).json({ items: trips });
};
