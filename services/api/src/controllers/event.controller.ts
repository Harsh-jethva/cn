import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { EventService } from '../services/event.service.js';
import {
  createEventDtoSchema,
  updateEventDtoSchema,
  listEventsQuerySchema,
  AuthErrorCode,
} from '@campusnav/shared';
import { CustomError } from '../middlewares/error.middleware.js';

export class EventController {
  /**
   * List campus events with filtering and search.
   */
  public static async listEvents(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = listEventsQuerySchema.parse(req.query);
      const events = await EventService.listEvents(query, req.user);
      res.status(200).json({
        success: true,
        data: events,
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
   * Get single campus event by ID.
   */
  public static async getEventById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'];
      if (!id || typeof id !== 'string') {
        const err: CustomError = new Error('Event ID parameter is required');
        err.statusCode = 400;
        err.code = AuthErrorCode.NOT_FOUND;
        return next(err);
      }

      const event = await EventService.getEventById(id, req.user);
      res.status(200).json({
        success: true,
        data: event,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      next(error);
    }
  }

  /**
   * Create a new campus event (Admin / Manager only).
   */
  public static async createEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user?.userId) {
        const err: CustomError = new Error('Authentication required.');
        err.statusCode = 401;
        err.code = AuthErrorCode.UNAUTHORIZED;
        return next(err);
      }

      const dto = createEventDtoSchema.parse(req.body);
      const event = await EventService.createEvent(dto, req.user.userId);
      res.status(201).json({
        success: true,
        data: event,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      if (error instanceof z.ZodError) {
        const err: CustomError = new Error('Invalid event creation payload');
        err.statusCode = 400;
        err.details = error.errors;
        return next(err);
      }
      next(error);
    }
  }

  /**
   * Update an existing event (Admin / Manager only).
   */
  public static async updateEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'];
      if (!id || typeof id !== 'string') {
        const err: CustomError = new Error('Event ID parameter is required');
        err.statusCode = 400;
        err.code = AuthErrorCode.NOT_FOUND;
        return next(err);
      }

      const dto = updateEventDtoSchema.parse(req.body);
      const event = await EventService.updateEvent(id, dto);
      res.status(200).json({
        success: true,
        data: event,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      if (error instanceof z.ZodError) {
        const err: CustomError = new Error('Invalid event update payload');
        err.statusCode = 400;
        err.details = error.errors;
        return next(err);
      }
      next(error);
    }
  }

  /**
   * Publish an event.
   */
  public static async publishEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'];
      if (!id || typeof id !== 'string') {
        const err: CustomError = new Error('Event ID parameter is required');
        err.statusCode = 400;
        return next(err);
      }
      const event = await EventService.publishEvent(id);
      res.status(200).json({
        success: true,
        data: event,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      next(error);
    }
  }

  /**
   * Unpublish an event.
   */
  public static async unpublishEvent(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const id = req.params['id'];
      if (!id || typeof id !== 'string') {
        const err: CustomError = new Error('Event ID parameter is required');
        err.statusCode = 400;
        return next(err);
      }
      const event = await EventService.unpublishEvent(id);
      res.status(200).json({
        success: true,
        data: event,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      next(error);
    }
  }

  /**
   * Cancel an event.
   */
  public static async cancelEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'];
      if (!id || typeof id !== 'string') {
        const err: CustomError = new Error('Event ID parameter is required');
        err.statusCode = 400;
        return next(err);
      }
      const event = await EventService.cancelEvent(id);
      res.status(200).json({
        success: true,
        data: event,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      next(error);
    }
  }

  /**
   * Delete an event.
   */
  public static async deleteEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = req.params['id'];
      if (!id || typeof id !== 'string') {
        const err: CustomError = new Error('Event ID parameter is required');
        err.statusCode = 400;
        return next(err);
      }
      const result = await EventService.deleteEvent(id);
      res.status(200).json({
        success: true,
        data: result,
        timestamp: new Date().toISOString(),
      });
    } catch (error: unknown) {
      next(error);
    }
  }
}
