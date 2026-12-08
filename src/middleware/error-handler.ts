import * as z from "zod";
import type { ErrorRequestHandler } from "express";
import { AppError } from "../errors/app-error.js";

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  // 1. Zod validation errors
  if (err instanceof z.ZodError) {
    res.status(400).json({
      error: {
        message: "Validation failed",
        issues: err.issues.map((issue) => ({
          path: issue.path,
          message: issue.message,
        })),
      },
    });
    return;
  }

  // 2. Our application errors
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        message: err.message,
      },
    });
    return;
  }

  // 3. Client mistakes caught while reading the request (bad JSON, body too large)
    if (
    typeof err.status === "number" &&
    err.status >= 400 &&
    err.status < 500 &&
    err.expose === true
    ) {
    res.status(err.status).json({
        error: {
        message: err.type === "entity.parse.failed" ? "Invalid JSON" : err.message,
        },
    });
    return;
    }

  // 3. Unexpected errors
  console.error(err);

  res.status(500).json({
    error: {
      message: "Internal server error",
    },
  });
};