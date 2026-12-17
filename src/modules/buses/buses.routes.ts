import { Router } from 'express';

import { createBus, listBuses } from './buses.controller.js';
import { requireAuth } from '../../middleware/require-auth.js';
import { requireRole } from '../../middleware/require-role.js';
import { validate } from '../../middleware/validate.js';
import { createBusSchema } from './buses.schemas.js';

const busesRouter = Router();

busesRouter.post(
  '/',
  requireAuth,
  requireRole('admin'),
  validate({ body: createBusSchema }),
  createBus,
);

busesRouter.get(
  '/',
  requireAuth,
  requireRole('admin'),
  listBuses,
);

export { busesRouter };