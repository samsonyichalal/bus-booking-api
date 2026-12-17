import { prisma } from '../../db/prisma.js';
import type { CreateBusBody } from './buses.schemas.js';
import { AppError } from '../../errors/app-error.js';
import { isUniqueViolation } from '../../db/prisma-errors.js';

export const createBusService = async (input: CreateBusBody) => {
  try {
    const bus = await prisma.bus.create({
      data: {
        plateNumber: input.plateNumber,
        seatCapacity: input.seatCapacity,
        seats: {
          create: Array.from({ length: input.seatCapacity }, (_, index) => {
            return { seatNumber: index + 1 };
          }),
        },
      },

      select: {
        id: true,
        plateNumber: true,
        seatCapacity: true,
        _count: {
          select: {
            seats: true,
          },
        },
      },
    });

    return {
      id: bus.id,
      plateNumber: bus.plateNumber,
      seatCapacity: bus.seatCapacity,
      seatCount: bus._count.seats,
    };
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError(409, 'Plate number already registered');
    }

    throw error;
  }
};

export const listBusesService = async () => {
  const buses = await prisma.bus.findMany({
    orderBy: {
      plateNumber: 'asc',
    },

    select: {
      id: true,
      plateNumber: true,
      seatCapacity: true,
    }
  });

  return buses;
};
