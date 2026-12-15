import { prisma } from '../../db/prisma.js';
import { AppError } from '../../errors/app-error.js';
import type {
  createStationBody,
  updateStationBody,
} from './stations.schemas.js';

export const createStationService = async (input: createStationBody) => {
  try {
    return await prisma.station.create({
      data: {
        city: input.city,
      },
    });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    ) {
      throw new AppError(409, 'A station for this city already exists');
    }

    throw error;
  }
};

export const getStationsService = () => {
  return prisma.station.findMany({
    orderBy: {
      city: 'asc',
    },
  });
};

export const getStationByIdService = async (stationId: string) => {
  const station = await prisma.station.findUnique({
    where: {
      id: stationId,
    },
  });

  if (!station) {
    throw new AppError(404, 'Station not found');
  }

  return station;
};

export const updateStationService = async (
  stationId: string,
  input: updateStationBody
) => {
  try {
    const station = await prisma.station.update({
      where: {
        id: stationId,
      },
      data: {
        city: input.city,
      },
    });

    return station;
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    ) {
      throw new AppError(409, 'A station for this city already exists');
    }

    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2025'
    ) {
      throw new AppError(404, 'Station not found');
    }

    throw error;
  }
};
