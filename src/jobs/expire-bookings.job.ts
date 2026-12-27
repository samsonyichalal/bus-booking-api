import { prisma } from "../db/prisma.js";
import { logger } from "../config/logger.js";
import { expirePendingBookings } from "../modules/bookings/bookings.expiry.js";

const EXPIRY_INTERVAL_MS = 60 * 1000;

let timer: NodeJS.Timeout | undefined;
let currentRun: Promise<void> | undefined;

const runExpiry = (): void => {
  if (currentRun) return;

  currentRun = (async () => {
    try {
      const expiredCount = await expirePendingBookings(
        prisma,
        { kind: "all" },
        new Date(),
      );

      if (expiredCount > 0) {
        logger.info({ expiredCount }, "Expired pending bookings");
      }
    } catch (error) {
      logger.error(
        { err: error },
        "Failed to expire pending bookings",
      );
    }
  })().finally(() => {
    currentRun = undefined;
  });
};

export const startBookingExpiryJob = (): void => {
  if (timer) return;

  timer = setInterval(runExpiry, EXPIRY_INTERVAL_MS);

  timer.unref();

  logger.info("Booking expiry job started");
};

export const stopBookingExpiryJob = async (): Promise<void> => {
  if (timer) {
    clearInterval(timer);
    timer = undefined;

    logger.info("Booking expiry job stopped");
  }

  await currentRun;
};