import { Router } from 'express';
import { DirectoryController } from '../controllers/directory.controller.js';
import { authenticate, optionalAuthenticate, requireRole } from '../middlewares/auth.middleware.js';
import { UserRole } from '@campusnav/shared';

export const directoryRouter: Router = Router();

// Public & Student Directory Browsing
directoryRouter.get('/', optionalAuthenticate, DirectoryController.listFacilities);
directoryRouter.get('/:id', optionalAuthenticate, DirectoryController.getFacilityById);

// Admin & Campus Manager Directory Facility Management
directoryRouter.post(
  '/',
  authenticate,
  requireRole([UserRole.ADMIN, UserRole.CAMPUS_MANAGER]),
  DirectoryController.createFacility,
);

directoryRouter.patch(
  '/:id',
  authenticate,
  requireRole([UserRole.ADMIN, UserRole.CAMPUS_MANAGER]),
  DirectoryController.updateFacility,
);

directoryRouter.delete(
  '/:id',
  authenticate,
  requireRole([UserRole.ADMIN, UserRole.CAMPUS_MANAGER]),
  DirectoryController.deleteFacility,
);
