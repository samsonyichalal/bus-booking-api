import type { Request, Response } from 'express';
import { prisma } from '../../db/prisma.js';

export const getHealth = async (
  _req: Request,
  res: Response
): Promise<void> => {
  res.status(200).json({
    status: 'ok',
  });
};

export const getHealthDb = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      status: 'ok',
      database: 'up',
    });
  } catch (error) {
    console.error('Database health check failed:', error);

    res.status(503).json({
      status: 'error',
      database: 'down',
    });
  }
};
