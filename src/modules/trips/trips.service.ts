import { prisma } from '../../db/prisma.js';
import { AppError } from '../../errors/app-error.js';
import type { CreateTripBody, SearchTripsQuery } from './trips.schemas.js';
import {
  isUniqueViolation,
  isRecordNotFoundOrForeignKeyViolation,
} from '../../db/prisma-errors.js';
import { addisDayRange } from '../../lib/addis-time.js';

export const createTripService = async (input: CreateTripBody) => {
  if (input.departureTime <= new Date()) {
    throw new AppError(400, 'Departure time must be in the future');
  }

  try {
    const trip = await prisma.trip.create({
      data: {
        busId: input.busId,
        originStationId: input.originStationId,
        destinationStationId: input.destinationStationId,
        price: input.price,
        departureTime: input.departureTime,
      },

      select: {
        id: true,
        originStation: {
          select: {
            city: true,
          },
        },
        destinationStation: {
          select: {
            city: true,
          },
        },
        price: true,
        departureTime: true,
      },
    });

    return {
      ...trip,
      price: trip.price.toString(),
    };
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError(
        409,
        'This bus already has a scheduled trip at that departure time'
      );
    }
    if (isRecordNotFoundOrForeignKeyViolation(error)) {
      throw new AppError(404, 'Bus or station not found');
    }
    throw error;
  }
};

export const searchTripsService = async (input: SearchTripsQuery) => {
  const now = new Date();

  const dateRange = input.date ? addisDayRange(input.date) : undefined;

  const trips = await prisma.trip.findMany({
    where: {
      status: 'scheduled',
      departureTime: dateRange
        ? { gte: dateRange.start > now ? dateRange.start : now, lt: dateRange.end }
        : { gt: now },

      ...(input.originStationId !== undefined
        ? { originStationId: input.originStationId }
        : {}),

      ...(input.destinationStationId !== undefined
        ? { destinationStationId: input.destinationStationId }
        : {}),
    },

    select: {
      id: true,
      departureTime: true,
      price: true,

      originStation: {
        select: {
          city: true,
        },
      },

      destinationStation: {
        select: {
          city: true,
        },
      },
    },

    orderBy: [
      { departureTime: 'asc' },
      { id: 'asc' },
    ],

    skip: input.offset,
    take: input.limit,
  });

  return trips.map((trip) => ({
    ...trip,
    price: trip.price.toString(),
  }));
};
