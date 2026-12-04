import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { SpatialService } from '../services/spatial.service.js';
import { CampusRoutingService } from '../services/campus-routing.service.js';
import {
  calculateRouteRequestDtoSchema,
  campusRouteRequestSchema,
  searchLocationsQuerySchema,
  AuthErrorCode,
} from '@campusnav/shared';
import { CustomError } from '../middlewares/error.middleware.js';

export class NavigationController {
  /**
   * List or search verified campus locations.
   */
  public static async listLocations(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const query = searchLocationsQuerySchema.parse(req.query);
      const locations = await SpatialService.listLocations(
        query.query,
        query.verificationStatus,
        query.limit,
      );
      res.status(200).json({
        success: true,
        data: locations,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      if (error instanceof z.ZodError) {
        const err: CustomError = new Error('Invalid query parameters');
        err.statusCode = 400;
        err.details = error.errors;
        return next(err);
      }
      next(error);
    }
  }

  /**
   * Get location details and associated exterior entrances by ID.
   */
  public static async getLocationById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const locationId = req.params['id'];
      if (!locationId || typeof locationId !== 'string') {
        const err: CustomError = new Error('Location ID parameter is required');
        err.statusCode = 400;
        err.code = AuthErrorCode.NOT_FOUND;
        return next(err);
      }
      const data = await SpatialService.getLocationById(locationId);
      res.status(200).json({
        success: true,
        data,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      next(error);
    }
  }

  /**
   * Calculate pedestrian route on the production CHARUSAT planar graph (Phase 3E).
   * Protected endpoint requiring authentication (STUDENT or ADMIN).
   * Strict anti-fabrication: rejects unverified entrances, synthetic centroids, and out-of-bounds GPS.
   */
  public static async calculateCampusRoute(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      // Backward compatibility: delegate legacy payload ONLY when canonical GIS metadata is not active
      // (or when explicit test-only opt-in is enabled in NODE_ENV=test)
      if (req.body?.destination?.locationId || req.body?.origin?.coordinates) {
        return NavigationController.calculateRoute(req, res, next);
      }

      const dto = campusRouteRequestSchema.parse(req.body);
      const result = CampusRoutingService.routeCampus(dto, req.user);
      const statusCode = result.success ? 200 : 400;
      res.status(statusCode).json(result);
    } catch (error: unknown) {
      if (error instanceof z.ZodError) {
        const err: CustomError = new Error('Invalid navigation route request payload');
        err.statusCode = 400;
        err.details = error.errors;
        return next(err);
      }
      next(error);
    }
  }

  /**
   * Legacy pedestrian route calculation endpoint (Phase 3).
   * Disabled whenever canonical CHARUSAT GIS metadata is active (except explicit test-only opt-in).
   */
  public static async calculateRoute(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const canonicalActive = await SpatialService.hasCanonicalGisMetadata();
      const testOptIn =
        process.env.NODE_ENV === 'test' &&
        process.env.ALLOW_LEGACY_ROUTING_TEST_ONLY === 'true';

      if (canonicalActive && !testOptIn) {
        const err: CustomError = new Error(
          'Legacy MongoDB route calculation is disabled while canonical CHARUSAT GIS data is active. Use the canonical /navigation/routes request payload.',
        );
        err.statusCode = 400;
        err.code = AuthErrorCode.INVALID_DESTINATION;
        return next(err);
      }

      const dto = calculateRouteRequestDtoSchema.parse(req.body);
      const routeData = await SpatialService.calculateRoute(dto);
      res.status(200).json({
        success: true,
        data: {
          building: routeData.building,
          destinationEntrance: routeData.destinationEntrance,
          route: routeData.result,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      if (error instanceof z.ZodError) {
        const err: CustomError = new Error('Invalid route request parameters');
        err.statusCode = 400;
        err.details = error.errors;
        return next(err);
      }
      next(error);
    }
  }

  /**
   * Returns all active campus spatial features (buildings, entrances, pedestrian paths).
   */
  public static async getMapFeatures(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const features = await SpatialService.getMapFeatures();
      const etag = `"${features.datasetVersion}"`;
      res.setHeader('ETag', etag);

      const ifNoneMatch = req.headers['if-none-match'];
      if (ifNoneMatch === etag || ifNoneMatch === features.datasetVersion) {
        res.status(304).end();
        return;
      }

      res.status(200).json({
        success: true,
        data: features,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      next(error);
    }
  }

  /**
   * Returns active pedestrian graph network version metadata.
   */
  public static async getGraphInfo(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const graph = await SpatialService.loadGraphNetwork();
      res.status(200).json({
        success: true,
        data: {
          version: graph.version,
          nodeCount: graph.nodes.size,
          edgeCount: graph.edges.size,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      next(error);
    }
  }
}
