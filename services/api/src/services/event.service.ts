import { randomUUID } from 'crypto';
import {
  CampusEvent,
  CreateEventDto,
  UpdateEventDto,
  ListEventsQueryDto,
  EventStatus,
  EventVisibility,
  LocationVerificationStatus,
  UserRole,
  AuthErrorCode,
} from '@campusnav/shared';
import { EventModel, IEvent } from '../models/event.model.js';
import { BuildingModel, IBuilding } from '../models/building.model.js';
import { EntranceModel } from '../models/entrance.model.js';
import { toBuildingLocation } from './spatial.service.js';
import { CustomError } from '../middlewares/error.middleware.js';
import { TokenPayload } from '../utils/jwt.utils.js';

export class EventService {
  /**
   * Evaluates whether an event location is eligible for pedestrian navigation routing.
   * Navigation is available strictly when:
   * 1. Target building location exists and is active.
   * 2. Target building has VERIFIED verificationStatus.
   * 3. Target building has at least one active, VERIFIED, pedestrian-accessible exterior entrance.
   */
  public static async isNavigationAvailable(locationId: string): Promise<boolean> {
    const building = await BuildingModel.findOne({ id: locationId, isActive: true });
    if (!building || building.needsReview) return false;

    if (building.verificationStatus !== LocationVerificationStatus.VERIFIED) {
      return false;
    }

    const verifiedEntrance = await EntranceModel.findOne({
      buildingId: locationId,
      isActive: true,
      verificationStatus: LocationVerificationStatus.VERIFIED,
      isPedestrianAccessible: true,
    });

    return !!verifiedEntrance;
  }

  /**
   * Resolves a Mongoose event document into a public/client-facing CampusEvent object.
   */
  public static async toCampusEvent(
    doc: IEvent,
    buildingDoc?: IBuilding | null,
  ): Promise<CampusEvent> {
    const building =
      buildingDoc !== undefined
        ? buildingDoc
        : await BuildingModel.findOne({ id: doc.locationId, isActive: true });

    const isNeedsReview = Boolean(doc.needsReview || building?.needsReview);
    const navigationAvailable = isNeedsReview
      ? false
      : await this.isNavigationAvailable(doc.locationId);

    return {
      id: doc.id,
      title: doc.title,
      description: doc.description,
      organizer: doc.organizer,
      startAt: doc.startAt.toISOString(),
      endAt: doc.endAt.toISOString(),
      locationId: doc.locationId,
      status: doc.status,
      visibility: doc.visibility,
      navigationAvailable,
      needsReview: isNeedsReview || undefined,
      reviewReason: doc.reviewReason || building?.reviewReason || undefined,
      location: building ? toBuildingLocation(building) : null,
      createdBy: doc.createdBy,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    };
  }

  /**
   * Validates that the referenced locationId exists, is active, and is not deprecated.
   */
  public static async validateLocationId(locationId: string): Promise<IBuilding> {
    const building = await BuildingModel.findOne({ id: locationId, isActive: true });
    if (!building) {
      const err: CustomError = new Error(
        `Invalid locationId: Location '${locationId}' does not exist in campus database.`,
      );
      err.statusCode = 400;
      err.code = AuthErrorCode.INVALID_DESTINATION;
      throw err;
    }

    if (building.verificationStatus === LocationVerificationStatus.DEPRECATED) {
      const err: CustomError = new Error(
        `Invalid locationId: Location '${locationId}' is deprecated and cannot be assigned to events.`,
      );
      err.statusCode = 400;
      err.code = AuthErrorCode.INVALID_DESTINATION;
      throw err;
    }

    return building;
  }

  /**
   * List campus events based on audience visibility, query filters, and caller identity.
   */
  public static async listEvents(
    query: ListEventsQueryDto,
    user?: TokenPayload,
  ): Promise<CampusEvent[]> {
    const filter: Record<string, unknown> = { isActive: true };

    const isAdminOrManager =
      user && (user.role === UserRole.ADMIN || user.role === UserRole.CAMPUS_MANAGER);
    const isStudent = user && user.role === UserRole.STUDENT;

    // Audience Visibility & Status Permissions
    if (isAdminOrManager) {
      if (query.status) {
        filter.status = query.status;
      }
      if (query.visibility) {
        filter.visibility = query.visibility;
      }
    } else if (isStudent) {
      // Students can view published events (both public and student-only)
      filter.status = EventStatus.PUBLISHED;
      if (query.visibility) {
        filter.visibility = query.visibility;
      }
    } else {
      // Guests can only view published public events
      filter.status = EventStatus.PUBLISHED;
      filter.visibility = EventVisibility.PUBLIC;
    }

    if (query.locationId) {
      filter.locationId = query.locationId;
    }

    if (query.upcoming) {
      filter.endAt = { $gte: new Date() };
    }

    if (query.search && query.search.trim().length > 0) {
      const regex = new RegExp(query.search.trim(), 'i');
      filter.$or = [{ title: regex }, { organizer: regex }, { description: regex }];
    }

    const limit = query.limit || 50;
    const page = query.page || 1;
    const skip = (page - 1) * limit;

    const eventDocs = await EventModel.find(filter)
      .sort({ startAt: 1 })
      .skip(skip)
      .limit(limit)
      .exec();

    // Batch resolve building docs to optimize performance
    const locationIds = Array.from(new Set(eventDocs.map((e) => e.locationId)));
    const buildings = await BuildingModel.find({ id: { $in: locationIds } }).exec();
    const buildingMap = new Map<string, IBuilding>();
    for (const b of buildings) {
      buildingMap.set(b.id, b);
    }

    const results: CampusEvent[] = [];
    for (const doc of eventDocs) {
      const bDoc = buildingMap.get(doc.locationId) || null;
      results.push(await this.toCampusEvent(doc, bDoc));
    }

    return results;
  }

  /**
   * Get single campus event details by ID with permission checks.
   */
  public static async getEventById(id: string, user?: TokenPayload): Promise<CampusEvent> {
    const eventDoc = await EventModel.findOne({ id, isActive: true });
    if (!eventDoc) {
      const err: CustomError = new Error(`Event not found with ID: ${id}`);
      err.statusCode = 404;
      err.code = AuthErrorCode.NOT_FOUND;
      throw err;
    }

    const isAdminOrManager =
      user && (user.role === UserRole.ADMIN || user.role === UserRole.CAMPUS_MANAGER);
    const isStudent = user && user.role === UserRole.STUDENT;

    // Enforce visibility restrictions
    if (!isAdminOrManager) {
      if (eventDoc.status !== EventStatus.PUBLISHED) {
        const err: CustomError = new Error(`Event not found with ID: ${id}`);
        err.statusCode = 404;
        err.code = AuthErrorCode.NOT_FOUND;
        throw err;
      }

      if (eventDoc.visibility === EventVisibility.STUDENTS_ONLY && !isStudent) {
        const err: CustomError = new Error(
          'This event is restricted to authenticated CHARUSAT students.',
        );
        err.statusCode = 403;
        err.code = AuthErrorCode.FORBIDDEN;
        throw err;
      }
    }

    return this.toCampusEvent(eventDoc);
  }

  /**
   * Create a new campus event (Admin / Manager only).
   */
  public static async createEvent(dto: CreateEventDto, userId: string): Promise<CampusEvent> {
    const building = await this.validateLocationId(dto.locationId);

    const startAt = new Date(dto.startAt);
    const endAt = new Date(dto.endAt);

    if (endAt.getTime() <= startAt.getTime()) {
      const err: CustomError = new Error('endAt must be strictly after startAt.');
      err.statusCode = 400;
      throw err;
    }

    const eventId = `evt_${randomUUID().replace(/-/g, '').substring(0, 16)}`;

    const eventDoc = await EventModel.create({
      id: eventId,
      title: dto.title.trim(),
      description: dto.description.trim(),
      organizer: dto.organizer.trim(),
      startAt,
      endAt,
      locationId: dto.locationId,
      status: dto.status || EventStatus.DRAFT,
      visibility: dto.visibility || EventVisibility.PUBLIC,
      createdBy: userId,
      isActive: true,
    });

    return this.toCampusEvent(eventDoc, building);
  }

  /**
   * Update an existing campus event (Admin / Manager only).
   */
  public static async updateEvent(id: string, dto: UpdateEventDto): Promise<CampusEvent> {
    const eventDoc = await EventModel.findOne({ id, isActive: true });
    if (!eventDoc) {
      const err: CustomError = new Error(`Event not found with ID: ${id}`);
      err.statusCode = 404;
      err.code = AuthErrorCode.NOT_FOUND;
      throw err;
    }

    if (dto.locationId && dto.locationId !== eventDoc.locationId) {
      await this.validateLocationId(dto.locationId);
      eventDoc.locationId = dto.locationId;
    }

    if (dto.title) eventDoc.title = dto.title.trim();
    if (dto.description) eventDoc.description = dto.description.trim();
    if (dto.organizer) eventDoc.organizer = dto.organizer.trim();
    if (dto.startAt) eventDoc.startAt = new Date(dto.startAt);
    if (dto.endAt) eventDoc.endAt = new Date(dto.endAt);
    if (dto.status) eventDoc.status = dto.status;
    if (dto.visibility) eventDoc.visibility = dto.visibility;

    if (eventDoc.endAt.getTime() <= eventDoc.startAt.getTime()) {
      const err: CustomError = new Error('endAt must be strictly after startAt.');
      err.statusCode = 400;
      throw err;
    }

    await eventDoc.save();
    return this.toCampusEvent(eventDoc);
  }

  /**
   * Publish a draft event.
   */
  public static async publishEvent(id: string): Promise<CampusEvent> {
    return this.updateEvent(id, { status: EventStatus.PUBLISHED });
  }

  /**
   * Unpublish an event (returns to DRAFT).
   */
  public static async unpublishEvent(id: string): Promise<CampusEvent> {
    return this.updateEvent(id, { status: EventStatus.DRAFT });
  }

  /**
   * Cancel an event.
   */
  public static async cancelEvent(id: string): Promise<CampusEvent> {
    return this.updateEvent(id, { status: EventStatus.CANCELLED });
  }

  /**
   * Delete an event record. Deleting an event NEVER removes location data.
   */
  public static async deleteEvent(id: string): Promise<{ message: string }> {
    const eventDoc = await EventModel.findOne({ id, isActive: true });
    if (!eventDoc) {
      const err: CustomError = new Error(`Event not found with ID: ${id}`);
      err.statusCode = 404;
      err.code = AuthErrorCode.NOT_FOUND;
      throw err;
    }

    await EventModel.deleteOne({ id });
    return { message: `Event '${id}' has been permanently deleted.` };
  }
}
