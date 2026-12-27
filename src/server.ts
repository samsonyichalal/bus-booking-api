import { app } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { prisma } from "./db/prisma.js";
import {
  startBookingExpiryJob,
  stopBookingExpiryJob,
} from "./jobs/expire-bookings.job.js";

const port = env.port;

const server = app.listen(port, () => {
  logger.info({ port }, "Server started");

  startBookingExpiryJob();
});

let isShuttingDown = false;

const shutdown = async (): Promise<void> => {
  if (isShuttingDown) return;

  isShuttingDown = true;

  logger.info("SIGTERM received. Starting graceful shutdown");

  try {
    const serverClosePromise = new Promise<void>((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      });
    });

    await Promise.all([
      stopBookingExpiryJob(),
      serverClosePromise,
    ]);

    await prisma.$disconnect();

    logger.info("Graceful shutdown completed");
  } catch (error) {
    logger.error(
      { err: error },
      "Error during graceful shutdown",
    );

    process.exitCode = 1;
  }
};

process.on("SIGTERM", () => {
  void shutdown();
});