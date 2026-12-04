import { Router } from 'express';
import { NavigationController } from '../controllers/navigation.controller.js';
import { authenticate, requireRole } from '../middlewares/auth.middleware.js';
import { UserRole } from '@campusnav/shared';

export const navigationRouter: Router = Router();

// Public / Guest Location Discovery Endpoints
navigationRouter.get('/locations', NavigationController.listLocations);
navigationRouter.get('/locations/:id', NavigationController.getLocationById);
navigationRouter.get('/features', NavigationController.getMapFeatures);
navigationRouter.get('/graph', NavigationController.getGraphInfo);

// Protected Pedestrian Route Calculation Endpoints (Requires Authenticated Student or Admin)
navigationRouter.post(
  '/routes',
  authenticate,
  requireRole([UserRole.STUDENT, UserRole.ADMIN]),
  NavigationController.calculateCampusRoute,
);

navigationRouter.post(
  '/route',
  authenticate,
  requireRole([UserRole.STUDENT, UserRole.ADMIN]),
  NavigationController.calculateCampusRoute,
);

