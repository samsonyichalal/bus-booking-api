import { prisma } from '../../db/prisma.js';
import type { CreateBookingBody, GetBookingsQuery } from './bookings.schemas.js';
import { AppError } from '../../errors/app-error.js';
import { expirePendingBookings } from './bookings.expiry.js';
import { BOOKING_HOLD_DURATION_MS } from './bookings.constants.js';
import { isUniqueViolation } from '../../db/prisma-errors.js';



export const createBookingService = async (userId: string, input: CreateBookingBody) => {
  try {
    return await prisma.$transaction(async (tx) => {
      const now = new Date();

      // Find the requested trip.
      const trip = await tx.trip.findUnique({
        where: {
          id: input.tripId,
        },
        select: {
          id: true,
          busId: true,
          price: true,
          departureTime: true,
          status: true,
          originStation: {
            select: { city: true },
          },
          destinationStation: {
            select: { city: true },
          },
        },
      });

      if (!trip) {
        throw new AppError(404, "Trip not found");
      }

      // Ensure the trip is open for booking.
      if (trip.status !== "scheduled" || trip.departureTime <= now) {
        throw new AppError(409, "Trip is not open for booking");
      }

      // Find the requested seat on this trip's bus.
      const seat = await tx.seat.findUnique({
        where: {
          seatNumber_busId: {
            seatNumber: input.seatNumber,
            busId: trip.busId,
          },
        },
        select: {
          id: true,
          seatNumber: true,
        },
      });

      if (!seat) {
        throw new AppError(404, "Seat not found");
      }

      // Expire this seat's overdue pending hold, if one exists.

      await expirePendingBookings(
        tx,
        {
          kind: "trip-seat",
          tripId: trip.id,
          seatId: seat.id,
        },
        now);

      // Calculate the new booking's expiration time.
      const expiresAt = new Date(now.getTime() + BOOKING_HOLD_DURATION_MS)

      // Create the booking.
      const booking = await tx.booking.create({
        data: {
          userId: userId,
          busId: trip.busId,
          seatId: seat.id,
          tripId: trip.id,
          amount: trip.price,
          expiresAt,
        },
        select: {
          id: true,
          status: true,
          amount: true,
          expiresAt: true,
        }
      });

      // Return the booking information.
      return {
        id: booking.id,
        status: booking.status,
        expiresAt: booking.expiresAt,
        amount: booking.amount.toString(),
        seatNumber: seat.seatNumber,
        trip: {
          id: trip.id,
          origin: trip.originStation.city,
          destination: trip.destinationStation.city,
          departureTime: trip.departureTime,
        },
      };
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError(409, "This seat is already booked or temporarily held");
    }

    throw error;
  };
};

// Defines the two supported booking-list scopes
type BookingListScope =
  {
    kind: "user";
    userId: string;
  }
  | {
    kind: "all";
  };

const listBookings = async (
  scope: BookingListScope,
  input: GetBookingsQuery,
  now: Date,
) => {
  const scopeFilter =
    scope.kind === "user"
      ? { userId: scope.userId }
      : {};

  const bookings = await prisma.booking.findMany({
    where: {
      ...scopeFilter,
      OR:
        input.view === "active"
          ? [
            {
              status: "pending_payment",
              expiresAt: {gt: now}
            },
            {
              status: "confirmed",
              trip: {
                departureTime: { gt: now },
              },
            },
          ]
          : [
            { status: "cancelled" },
            { status: "expired" },
            {
              status: "confirmed",
              trip: {
                departureTime: { lte: now },
              },
            }
          ]
    },

    select: {
      id: true,
      status: true,
      amount: true,
      createdAt: true,
      expiresAt: true,

      user: {
        select: {
          id: true,
          email: true,
        },
      },

      seat: {
        select: {
          seatNumber: true,
        },
      },

      trip: {
        select: {
          id: true,
          departureTime: true,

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
      },
    },

    orderBy: [
      { createdAt: "desc" },
      { id: "desc" },
    ],

    skip: input.offset,
    take: input.limit,
  });

  return bookings.map((booking) => ({
      id: booking.id,
      status: booking.status,
      amount: booking.amount.toString(),
      createdAt: booking.createdAt,
      expiresAt: booking.expiresAt,

      customer: booking.user,

      seatNumber: booking.seat.seatNumber,

      trip: {
        id: booking.trip.id,
        origin: booking.trip.originStation.city,
        destination: booking.trip.destinationStation.city,
        departureTime: booking.trip.departureTime,
      },
    }));
};

// Get bookings belonging to one customer.
export const getMyBookingsService = async (
  userId: string,
  input: GetBookingsQuery,
) => {
  const now = new Date();

  await expirePendingBookings(
    prisma,
    {
      kind: "user",
      userId,
    },
    now,
  );

  return listBookings(
    {
      kind: "user",
      userId,
    },
    input,
    now,
  );
};

export const getAllBookingsService = async (
  input: GetBookingsQuery,
) => {

  const now = new Date();

  return listBookings(
    {
      kind: "all",
    },
    input,
    now,
  );
};

// Cancel a customer's own pending booking.
export const cancelBookingService = async (
  userId: string,
  bookingId: string,
) => {
  const now = new Date();

  await expirePendingBookings(
    prisma,
    {
      kind: "user",
      userId,
    },
    now,
  );

  const result = await prisma.booking.updateMany({
    where: {
      id: bookingId,
      userId,
      status: "pending_payment",
    },

    data: {
      status: "cancelled",
    },
  });

  if (result.count === 1) {
    return {
      id: bookingId,
      status: "cancelled",
    }
  };

  const booking = await prisma.booking.findFirst({
    where: {
      id: bookingId,
      userId,
    },

    select: {
      id: true,
    },
  });

  if (!booking) {
    throw new AppError(404, "Booking not found");
  };

  throw new AppError(409, "Only pending, unexpired bookings can be cancelled");
};
