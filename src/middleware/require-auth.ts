import type { RequestHandler } from 'express';
import { AppError } from '../errors/app-error.js';
import { verifyAccessToken } from '../modules/auth/lib/token.js';

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const authorization = req.get('authorization');

  if (!authorization) {
    throw new AppError(401, 'Authentication required');
  }

  const match = authorization.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    throw new AppError(401, 'Invalid authorization header');
  }

  const token = match[1];

  if (!token) {
    throw new AppError(401, 'Invalid authorization header');
  }

  req.auth = await verifyAccessToken(token);

  next();
};
