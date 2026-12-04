import { randomUUID } from 'crypto';
import {
  DirectoryFacility,
  CreateDirectoryFacilityDto,
  UpdateDirectoryFacilityDto,
  ListDirectoryFacilitiesQueryDto,
  DirectoryFacilityListResponse,
  LocationVerificationStatus,
  FacilityCapabilityStatus,
  AuthErrorCode,
} from '@campusnav/shared';
import { FacilityModel, IFacility } from '../models/facility.model.js';
import { BuildingModel, IBuilding } from '../models/building.model.js';
import { EntranceModel } from '../models/entrance.model.js';
import { toBuildingLocation } from './spatial.service.js';
import { CustomError } from '../middlewares/error.middleware.js';

function escapeRegex(text: string): string {
  return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
}

export class DirectoryService {
  /**
   * Evaluates whether a facility's building is eligible for pedestrian navigation.
   */
  public static async isNavigationAvailable(buildingId?: string): Promise<boolean> {
    if (!buildingId) return false;

    const building = await BuildingModel.findOne({ id: buildingId, isActive: true });
    if (
      !building ||
      building.needsReview ||
      building.verificationStatus === LocationVerificationStatus.DEPRECATED ||
      building.capabilityStatus === FacilityCapabilityStatus.BLOCKED_NO_TRACEABLE_PATH
    ) {
      return false;
    }

    if (
      building.verificationStatus === LocationVerificationStatus.VERIFIED &&
      (building.capabilityStatus === FacilityCapabilityStatus.REACHABLE_APPROACH ||
        building.capabilityStatus === FacilityCapabilityStatus.REACHABLE_OUTER_WAYPOINT)
    ) {
      return true;
    }

    if (building.verificationStatus !== LocationVerificationStatus.VERIFIED) {
      return false;
    }

    const verifiedEntrance = await EntranceModel.findOne({
      buildingId,
      isActive: true,
      verificationStatus: LocationVerificationStatus.VERIFIED,
      isPedestrianAccessible: true,
    });

    return !!verifiedEntrance;
  }

  /**
   * Maps a Mongoose facility document to a client-facing DirectoryFacility payload.
   */
  public static async toDirectoryFacility(
    doc: IFacility,
    buildingDoc?: IBuilding | null,
  ): Promise<DirectoryFacility> {
    const building = doc.buildingId
      ? buildingDoc !== undefined
        ? buildingDoc
        : await BuildingModel.findOne({ id: doc.buildingId, isActive: true })
      : null;

    const isNeedsReview = Boolean(doc.needsReview || building?.needsReview);
    const navigationAvailable = isNeedsReview
      ? false
      : await this.isNavigationAvailable(doc.buildingId);

    return {
      id: doc.id,
      name: doc.name,
      shortName: doc.shortName || undefined,
      code: doc.code || undefined,
      category: doc.category,
      description: doc.description,
      departments: doc.departments || [],
      facilities: doc.facilities || [],
      amenities: doc.amenities || [],
      contactInfo: doc.contactInfo
        ? {
            email: doc.contactInfo.email || undefined,
            phone: doc.contactInfo.phone || undefined,
            officeHours: doc.contactInfo.officeHours || undefined,
            website: doc.contactInfo.website || undefined,
          }
        : undefined,
      textualGuidance: doc.textualGuidance || undefined,
      buildingId: doc.buildingId || undefined,
      building: building ? toBuildingLocation(building) : null,
      navigationAvailable,
      needsReview: isNeedsReview || undefined,
      reviewReason: doc.reviewReason || building?.reviewReason || undefined,
      isActive: doc.isActive,
      source: doc.source,
      sourceReference: doc.sourceReference || undefined,
      verificationStatus: doc.verificationStatus,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    };
  }

  /**
   * Retrieves a paginated list of facilities matching search, category, and building filters.
   */
  public static async listFacilities(
    query: ListDirectoryFacilitiesQueryDto,
  ): Promise<DirectoryFacilityListResponse> {
    const filter: Record<string, unknown> = { isActive: true };

    if (query.category) {
      filter.category = query.category;
    }

    if (query.buildingId) {
      filter.buildingId = query.buildingId;
    }

    if (query.verificationStatus) {
      filter.verificationStatus = query.verificationStatus;
    }

    if (query.q && query.q.trim().length > 0) {
      const searchRegex = new RegExp(escapeRegex(query.q.trim()), 'i');
      filter.$or = [
        { name: searchRegex },
        { shortName: searchRegex },
        { code: searchRegex },
        { description: searchRegex },
        { departments: searchRegex },
        { facilities: searchRegex },
        { amenities: searchRegex },
      ];
    }

    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 50));
    const skip = (page - 1) * limit;

    const [docs, total] = await Promise.all([
      FacilityModel.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
      FacilityModel.countDocuments(filter),
    ]);

    // Batch resolve building documents
    const buildingIds = Array.from(
      new Set(docs.map((d) => d.buildingId).filter(Boolean)),
    ) as string[];

    const buildings = await BuildingModel.find({ id: { $in: buildingIds }, isActive: true });
    const buildingMap = new Map<string, IBuilding>(buildings.map((b) => [b.id, b]));

    const items = await Promise.all(
      docs.map((doc) =>
        this.toDirectoryFacility(
          doc,
          doc.buildingId ? buildingMap.get(doc.buildingId) || null : null,
        ),
      ),
    );

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Retrieves a single facility by ID.
   */
  public static async getFacilityById(id: string): Promise<DirectoryFacility> {
    const doc = await FacilityModel.findOne({ id, isActive: true });
    if (!doc) {
      const err: CustomError = new Error(`Facility with ID '${id}' was not found.`);
      err.statusCode = 404;
      err.code = AuthErrorCode.INVALID_DESTINATION;
      throw err;
    }

    return this.toDirectoryFacility(doc);
  }

  /**
   * Creates a new directory facility entity.
   */
  public static async createFacility(dto: CreateDirectoryFacilityDto): Promise<DirectoryFacility> {
    if (dto.buildingId) {
      const building = await BuildingModel.findOne({ id: dto.buildingId, isActive: true });
      if (!building) {
        const err: CustomError = new Error(`Building with ID '${dto.buildingId}' does not exist.`);
        err.statusCode = 400;
        err.code = AuthErrorCode.INVALID_DESTINATION;
        throw err;
      }
    }

    const facilityId = `fac-${randomUUID().slice(0, 12)}`;
    const doc = await FacilityModel.create({
      id: facilityId,
      name: dto.name,
      shortName: dto.shortName,
      code: dto.code,
      category: dto.category,
      description: dto.description,
      departments: dto.departments || [],
      facilities: dto.facilities || [],
      amenities: dto.amenities || [],
      contactInfo: dto.contactInfo,
      textualGuidance: dto.textualGuidance,
      buildingId: dto.buildingId,
      source: dto.source || 'SYNTHETIC_TEST_FIXTURE',
      sourceReference: dto.sourceReference,
      verificationStatus: dto.verificationStatus || LocationVerificationStatus.UNVERIFIED,
      isActive: dto.isActive !== undefined ? dto.isActive : true,
    });

    return this.toDirectoryFacility(doc);
  }

  /**
   * Updates an existing directory facility entity.
   */
  public static async updateFacility(
    id: string,
    dto: UpdateDirectoryFacilityDto,
  ): Promise<DirectoryFacility> {
    const doc = await FacilityModel.findOne({ id });
    if (!doc) {
      const err: CustomError = new Error(`Facility with ID '${id}' was not found.`);
      err.statusCode = 404;
      err.code = AuthErrorCode.INVALID_DESTINATION;
      throw err;
    }

    if (dto.buildingId) {
      const building = await BuildingModel.findOne({ id: dto.buildingId, isActive: true });
      if (!building) {
        const err: CustomError = new Error(`Building with ID '${dto.buildingId}' does not exist.`);
        err.statusCode = 400;
        err.code = AuthErrorCode.INVALID_DESTINATION;
        throw err;
      }
      doc.buildingId = dto.buildingId;
    } else if (dto.buildingId === null) {
      doc.buildingId = undefined;
    }

    if (dto.name !== undefined) doc.name = dto.name;
    if (dto.shortName !== undefined) doc.shortName = dto.shortName;
    if (dto.code !== undefined) doc.code = dto.code;
    if (dto.category !== undefined) doc.category = dto.category;
    if (dto.description !== undefined) doc.description = dto.description;
    if (dto.departments !== undefined) doc.departments = dto.departments;
    if (dto.facilities !== undefined) doc.facilities = dto.facilities;
    if (dto.amenities !== undefined) doc.amenities = dto.amenities;
    if (dto.contactInfo !== undefined) doc.contactInfo = dto.contactInfo;
    if (dto.textualGuidance !== undefined) doc.textualGuidance = dto.textualGuidance;
    if (dto.source !== undefined) doc.source = dto.source;
    if (dto.sourceReference !== undefined) doc.sourceReference = dto.sourceReference;
    if (dto.verificationStatus !== undefined) doc.verificationStatus = dto.verificationStatus;
    if (dto.isActive !== undefined) doc.isActive = dto.isActive;

    await doc.save();
    return this.toDirectoryFacility(doc);
  }

  /**
   * Deactivates (soft delete) a directory facility entity.
   */
  public static async deleteFacility(id: string): Promise<void> {
    const doc = await FacilityModel.findOne({ id });
    if (!doc) {
      const err: CustomError = new Error(`Facility with ID '${id}' was not found.`);
      err.statusCode = 404;
      err.code = AuthErrorCode.INVALID_DESTINATION;
      throw err;
    }

    doc.isActive = false;
    await doc.save();
  }
}
