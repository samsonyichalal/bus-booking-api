import { prisma } from '../../db/prisma.js';

type BookingExpiryClient = Pick<typeof prisma, 'booking'>;

type BookingExpiryScop = {
    kind: "trip-seat";
    tripId: string;
    seatId: string;
}
| {
    kind: "user";
    userId: string;
}
| {
    kind: "all";

};

export const expirePendingBookings = async(
    db: BookingExpiryClient,
    scope: BookingExpiryScop,
    now: Date,
): Promise<number> => {
    const scopeFilter = 
      scope.kind === "trip-seat"
        ? {tripId: scope.tripId, seatId: scope.seatId}
        : scope.kind === "user"
          ? {userId: scope.userId}
          : {};
    
    const result = await db.booking.updateMany({
      where: {
        ...scopeFilter,
        status: "pending_payment",
        expiresAt: {
          lte: now
        },
      },

      data: {
        status: "expired",
      },
    });

    return result.count;
}