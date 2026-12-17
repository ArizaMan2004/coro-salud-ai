import { Router } from 'express';
import { healthRouter } from './health/health.router.js';
import authRouter from './auth/auth.router.js';
import usersRouter from './users/users.router.js';
import { uploadRouter } from './uploads/upload.router.js';
import ambulatoriesRouter from './ambulatories/ambulatories.router.js';
import aiRouter from './ai/ai.router.js';
import epidemicAlertsRouter from './epidemic-alerts/epidemic-alerts.router.js';
import campaignsRouter from './campaigns/campaigns.router.js';
import committeesRouter from './committees/committees.router.js';
import notificationsRouter from './notifications/notifications.router.js';
import deliveriesRouter from './deliveries/deliveries.router.js';
import { apiNotFound } from '../middlewares/error.js';

/**
 * Enrutador central de la API de Coro Salud IA (prj04).
 * Contratos completos en infra-docs/00-global/contratos-dominios/API-CONTRATOS.md.
 */
export const apiRouter = Router();

// Base de la plantilla oficial
apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/uploads', uploadRouter);

// Dominio: red ambulatoria, insumos, orientador IA y radar epidemiológico
apiRouter.use('/ambulatories', ambulatoriesRouter);
apiRouter.use('/ai', aiRouter);
apiRouter.use('/epidemic-alerts', epidemicAlertsRouter);
apiRouter.use('/campaigns', campaignsRouter);
apiRouter.use('/committees', committeesRouter);
apiRouter.use('/notifications', notificationsRouter);
apiRouter.use('/deliveries', deliveriesRouter);

apiRouter.use(apiNotFound);
