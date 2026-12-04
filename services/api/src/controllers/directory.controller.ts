import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  createDirectoryFacilityDtoSchema,
  updateDirectoryFacilityDtoSchema,
  listDirectoryFacilitiesQuerySchema,
  AuthErrorCode,
} from '@campusnav/shared';
import { DirectoryService } from '../services/directory.service.js';
import { CustomError } from '../middlewares/error.middleware.js';

export class DirectoryController {
  /**
   * GET /api/v1/directory
   * List and search campus directory facilities.
   */
  public static async listFacilities(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const query = listDirectoryFacilitiesQuerySchema.parse(req.query);
      const result = await DirectoryService.listFacilities(query);
      res.status(200).json({
        success: true,
        data: result,
        timestamp: new Date().toISOString(),
      });
    } catch (err: unknown) {
      if (err instanceof z.ZodError) {
        const customErr: CustomError = new Error('Invalid query parameters');
        customErr.statusCode = 400;
        customErr.details = err.errors;
        return next(customErr);
      }
      next(err);
    }
  }

  /**
   * GET /api/v1/directory/:id
   * Get single facility details by ID.
   */
  public static async getFacilityById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      if (!id || typeof id !== 'string') {
        const err: CustomError = new Error('Facility ID parameter is required');
        err.statusCode = 400;
        err.code = AuthErrorCode.NOT_FOUND;
        return next(err);
      }

      const facility = await DirectoryService.getFacilityById(id);
      res.status(200).json({
        success: true,
        data: facility,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/directory
   * Create a new directory facility (ADMIN & CAMPUS_MANAGER only).
   */
  public static async createFacility(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const dto = createDirectoryFacilityDtoSchema.parse(req.body);
      const facility = await DirectoryService.createFacility(dto);
      res.status(201).json({
        success: true,
        data: facility,
        timestamp: new Date().toISOString(),
      });
    } catch (err: unknown) {
      if (err instanceof z.ZodError) {
        const customErr: CustomError = new Error('Invalid directory creation payload');
        customErr.statusCode = 400;
        customErr.details = err.errors;
        return next(customErr);
      }
      next(err);
    }
  }

  /**
   * PATCH /api/v1/directory/:id
   * Update facility metadata (ADMIN & CAMPUS_MANAGER only).
   */
  public static async updateFacility(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      if (!id || typeof id !== 'string') {
        const err: CustomError = new Error('Facility ID parameter is required');
        err.statusCode = 400;
        err.code = AuthErrorCode.NOT_FOUND;
        return next(err);
      }

      const dto = updateDirectoryFacilityDtoSchema.parse(req.body);
      const facility = await DirectoryService.updateFacility(id, dto);
      res.status(200).json({
        success: true,
        data: facility,
        timestamp: new Date().toISOString(),
      });
    } catch (err: unknown) {
      if (err instanceof z.ZodError) {
        const customErr: CustomError = new Error('Invalid directory update payload');
        customErr.statusCode = 400;
        customErr.details = err.errors;
        return next(customErr);
      }
      next(err);
    }
  }

  /**
   * DELETE /api/v1/directory/:id
   * Soft-delete facility (ADMIN & CAMPUS_MANAGER only).
   */
  public static async deleteFacility(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { id } = req.params;
      if (!id || typeof id !== 'string') {
        const err: CustomError = new Error('Facility ID parameter is required');
        err.statusCode = 400;
        err.code = AuthErrorCode.NOT_FOUND;
        return next(err);
      }

      await DirectoryService.deleteFacility(id);
      res.status(200).json({
        success: true,
        data: { message: 'Facility deactivated successfully.' },
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      next(err);
    }
  }
}
