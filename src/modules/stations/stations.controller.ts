import {
  createStationService,
  getStationsService,
  getStationByIdService,
  updateStationService,
} from './stations.service.js';
import type { Request, Response } from 'express';
import type {
  createStationBody,
  stationParams,
  updateStationBody,
} from './stations.schemas.js';


export const createStation = async (
  req: Request<unknown, unknown, createStationBody>,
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

  res.status(200).json(stations);
};

export const getStationById = async (
  req: Request<stationParams>,
  res: Response
): Promise<void> => {
  const station = await getStationByIdService(req.params.stationId);

  res.status(200).json(station);
};

export const updateStation = async (
  req: Request<stationParams, unknown, updateStationBody>,
  res: Response
): Promise<void> => {
  const station = await updateStationService(req.params.stationId, req.body);

  res.status(200).json(station);
};
