import type { Request, Response } from 'express';
import { createBusService, listBusesService } from './buses.service.js';
import type { CreateBusBody } from './buses.schemas.js';

export const createBus = async (req: Request<unknown, unknown, CreateBusBody>, res: Response): Promise<void> => {
  const bus = await createBusService(req.body);

  res.status(201).json(bus);
};

export const listBuses = async (_req: Request, res: Response): Promise<void> => {
  const buses = await listBusesService();

  res.status(200).json({ items: buses });
};