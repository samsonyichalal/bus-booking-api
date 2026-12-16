import {
  createStation,
  getStations,
  updateStation,
} from './stations.controller.js';

import { requireAuth } from '../../middleware/require-auth.js';
import { requireRole } from '../../middleware/require-role.js';
import { validate } from '../../middleware/validate.js';
import { Router } from 'express';
import {
  createStationSchema,
  stationParamsSchema,
  updateStationSchema,
} from './stations.schemas.js';

const stationsRouter = Router();

stationsRouter.post(
  '/',
  requireAuth,
  requireRole('admin'),
  validate({ body: createStationSchema }),
  createStation
);

stationsRouter.get('/', getStations);

stationsRouter.patch(
  '/:stationId',
  requireAuth,
  requireRole('admin'),
  validate({
    body: updateStationSchema,
    params: stationParamsSchema,
  }),
  updateStation
);

export { stationsRouter };