import { Router, Request, Response, NextFunction } from 'express';
import { authenticate, requireRole } from '../middlewares/auth.middleware.js';
import { EventStatus, LocationVerificationStatus, UserRole } from '@campusnav/shared';
import { BuildingModel } from '../models/building.model.js';
import { EntranceModel } from '../models/entrance.model.js';
import { FacilityModel } from '../models/facility.model.js';
import { EventModel } from '../models/event.model.js';

export const adminRouter: Router = Router();

/**
 * Protected Admin Governance Dashboard endpoint:
 * Requires valid Access Token and ADMIN Role strictly.
 */
adminRouter.get(
  '/dashboard',
  authenticate,
  requireRole([UserRole.ADMIN]),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const [
        totalBuildings,
        verifiedBuildings,
        totalEntrances,
        verifiedEntrances,
        totalFacilities,
        publishedEvents,
        draftEvents,
      ] = await Promise.all([
        BuildingModel.countDocuments({ isActive: true }),
        BuildingModel.countDocuments({
          isActive: true,
          verificationStatus: LocationVerificationStatus.VERIFIED,
        }),
        EntranceModel.countDocuments({ isActive: true }),
        EntranceModel.countDocuments({
          isActive: true,
          verificationStatus: LocationVerificationStatus.VERIFIED,
        }),
        FacilityModel.countDocuments({ isActive: true }),
        EventModel.countDocuments({ isActive: true, status: EventStatus.PUBLISHED }),
        EventModel.countDocuments({ isActive: true, status: EventStatus.DRAFT }),
      ]);

      res.status(200).json({
        success: true,
        data: {
          message: 'Admin authorization verified successfully.',
          user: req.user,
          stats: {
            totalBuildings,
            verifiedBuildings,
            totalEntrances,
            verifiedEntrances,
            totalFacilities,
            publishedEvents,
            draftEvents,
          },
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  },
);
