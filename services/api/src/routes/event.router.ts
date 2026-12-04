import { Router } from 'express';
import { EventController } from '../controllers/event.controller.js';
import { authenticate, optionalAuthenticate, requireRole } from '../middlewares/auth.middleware.js';
import { UserRole } from '@campusnav/shared';

export const eventRouter: Router = Router();

// Public / Guest & Student Browsing
eventRouter.get('/', optionalAuthenticate, EventController.listEvents);
eventRouter.get('/:id', optionalAuthenticate, EventController.getEventById);

// Admin & Campus Manager Event Management
eventRouter.post(
  '/',
  authenticate,
  requireRole([UserRole.ADMIN, UserRole.CAMPUS_MANAGER]),
  EventController.createEvent,
);

eventRouter.patch(
  '/:id',
  authenticate,
  requireRole([UserRole.ADMIN, UserRole.CAMPUS_MANAGER]),
  EventController.updateEvent,
);

eventRouter.post(
  '/:id/publish',
  authenticate,
  requireRole([UserRole.ADMIN, UserRole.CAMPUS_MANAGER]),
  EventController.publishEvent,
);

eventRouter.post(
  '/:id/unpublish',
  authenticate,
  requireRole([UserRole.ADMIN, UserRole.CAMPUS_MANAGER]),
  EventController.unpublishEvent,
);

eventRouter.post(
  '/:id/cancel',
  authenticate,
  requireRole([UserRole.ADMIN, UserRole.CAMPUS_MANAGER]),
  EventController.cancelEvent,
);

eventRouter.delete(
  '/:id',
  authenticate,
  requireRole([UserRole.ADMIN, UserRole.CAMPUS_MANAGER]),
  EventController.deleteEvent,
);
