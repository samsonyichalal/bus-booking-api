import { prisma } from '../../db/prisma.js';
import { AppError } from '../../errors/app-error.js';
import type {
  CreateStationBody,
  UpdateStationBody,
} from './stations.schemas.js';
import { isUniqueViolation, isRecordNotFoundOrForeignKeyViolation } from '../../db/prisma-errors.js';

export const createStationService = async (input: CreateStationBody) => {
  try {
    return await prisma.station.create({
      data: {
        city: input.city,
      },
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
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

export const updateStationService = async (
  stationId: string,
  input: UpdateStationBody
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
    if (isUniqueViolation(error)) {
      throw new AppError(409, 'A station for this city already exists');
    }

    if (isRecordNotFoundOrForeignKeyViolation(error)) {
      throw new AppError(404, 'Station not found');
    }
    throw error;
  }
};
