import * as z from 'zod';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../errors/app-error.js';
import { Prisma } from '../generated/prisma/client.js';

export const notFoundHandler: RequestHandler = (_req, res) => {
  res.status(404).json({
    error: {
      message: 'Route not found',
    },
  });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  // Zod validation errors
  if (err instanceof z.ZodError) {
    res.status(400).json({
      error: {
        message: 'Validation failed',
        issues: err.issues.map((issue) => ({
          path: issue.path,
          message: issue.message,
        })),
      },
    });
    return;
  }

  // Our application errors
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        message: err.message,
      },
    });
    return;
  }

  // Client mistakes caught while reading the request (bad JSON, body too large)
  if (
    typeof err.status === 'number' &&
    err.status >= 400 &&
    err.status < 500 &&
    err.expose === true
  ) {
    res.status(err.status).json({
      error: {
        message:
          err.type === 'entity.parse.failed' ? 'Invalid JSON' : err.message,
      },
    });
    return;
  }

  // Database connectivity errors

  // Database connectivity errors
  const isConnectionRefused =
    err instanceof Prisma.PrismaClientKnownRequestError &&
    err.code === 'ECONNREFUSED';

  const isInitializationConnectionError =
    err instanceof Prisma.PrismaClientInitializationError &&
    ['P1001', 'P1002'].includes(err.errorCode ?? '');

  if (isConnectionRefused || isInitializationConnectionError) {
    console.error('Database connection failed:', err);

    res.status(503).json({
      error: {
        message: 'Database temporarily unavailable',
      },
    });
    return;
  }
  
  // Unexpected errors
  console.error(err);

  res.status(500).json({
    error: {
      message: 'Internal server error',
    },
  });
};
