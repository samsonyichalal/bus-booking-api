import {
  createStationService,
  getStationsService,
  updateStationService,
} from './stations.service.js';
import type { Request, Response } from 'express';
import type {
  CreateStationBody,
  StationParams,
  UpdateStationBody,
} from './stations.schemas.js';

export const createStation = async (
  req: Request<unknown, unknown, CreateStationBody>,
  res: Response
): Promise<void> => {
  const station = await createStationService(req.body);

  res.status(201).json(station);
};

export const getStations = async (
  _req: Request,
  res: Response
): Promise<void> => {
  const stations = await getStationsService();

  res.status(200).json({ items: stations });
};

export const updateStation = async (
  req: Request<StationParams, unknown, UpdateStationBody>,
  res: Response
): Promise<void> => {
  const station = await updateStationService(req.params.stationId, req.body);

  res.status(200).json(station);
};
