import {
  BuildingLocation,
  CampusBoundaryFeature,
  CampusGateFeature,
  ExteriorEntrance,
  CalculateRouteRequestDto,
  LocationVerificationStatus,
  AuthErrorCode,
  GeoJSONPointCoordinates,
} from '@campusnav/shared';
import {
  PedestrianGraphNetwork,
  AStarPathfinder,
  EntranceSelector,
  PathfindingResult,
} from '@campusnav/navigation';
import { BuildingModel, IBuilding } from '../models/building.model.js';
import { EntranceModel, IEntrance } from '../models/entrance.model.js';
import { PedestrianNodeModel } from '../models/pedestrian-node.model.js';
import { PedestrianEdgeModel } from '../models/pedestrian-edge.model.js';
import { CampusMetadataModel } from '../models/campus-metadata.model.js';
import { CustomError } from '../middlewares/error.middleware.js';

export function toBuildingLocation(doc: IBuilding): BuildingLocation {
  return {
    id: doc.id,
    name: doc.name,
    code: doc.code,
    description: doc.description,
    coordinates: doc.coordinates as GeoJSONPointCoordinates,
    footprintGeometry: doc.footprintGeometry as BuildingLocation['footprintGeometry'],
    exteriorEntranceIds: doc.exteriorEntranceIds,
    departmentNames: doc.departmentNames,
    verificationStatus: doc.verificationStatus,
    source: doc.source,
    sourceReference: doc.sourceReference,
    isActive: doc.isActive,
    textualGuidance: doc.textualGuidance,
    capabilityStatus: doc.capabilityStatus,
    needsReview: doc.needsReview,
    reviewReason: doc.reviewReason,
  };
}

export function toExteriorEntrance(doc: IEntrance): ExteriorEntrance {
  return {
    id: doc.id,
    buildingId: doc.buildingId,
    name: doc.name,
    coordinates: doc.coordinates as GeoJSONPointCoordinates,
    isPedestrianAccessible: doc.isPedestrianAccessible,
    isAccessibilityCompatible: doc.isAccessibilityCompatible,
    verificationStatus: doc.verificationStatus,
    source: doc.source,
    sourceReference: doc.sourceReference,
    isActive: doc.isActive,
  };
}

export class SpatialService {
  /**
   * Returns true when canonical CHARUSAT GIS metadata is active in MongoDB.
   */
  public static async hasCanonicalGisMetadata(): Promise<boolean> {
    const exists = await CampusMetadataModel.exists({ key: 'active' });
    return Boolean(exists);
  }

  /**
   * Search or list verified campus building locations.
   */
  public static async listLocations(
    query?: string,
    verificationStatus?: LocationVerificationStatus,
    limit: number = 20,
  ): Promise<BuildingLocation[]> {
    const excludeSynthetic = await this.hasCanonicalGisMetadata();
    const filter: Record<string, unknown> = {
      isActive: true,
      needsReview: { $ne: true },
    };

    if (excludeSynthetic) {
      filter.source = { $ne: 'SYNTHETIC_TEST_FIXTURE' };
    }

    if (verificationStatus) {
      filter.verificationStatus = verificationStatus;
    }

    if (query && query.trim().length > 0) {
      const regex = new RegExp(query.trim(), 'i');
      filter.$or = [{ name: regex }, { code: regex }, { departmentNames: regex }];
    }

    const docs = await BuildingModel.find(filter).limit(limit).exec();
    return docs.map(toBuildingLocation);
  }

  /**
   * Get location details and associated exterior entrances by building ID.
   */
  public static async getLocationById(id: string): Promise<{
    building: BuildingLocation;
    entrances: ExteriorEntrance[];
  }> {
    const excludeSynthetic = await this.hasCanonicalGisMetadata();
    const buildingFilter: Record<string, unknown> = {
      id,
      isActive: true,
      needsReview: { $ne: true },
    };
    const entranceFilter: Record<string, unknown> = { buildingId: id, isActive: true };

    if (excludeSynthetic) {
      buildingFilter.source = { $ne: 'SYNTHETIC_TEST_FIXTURE' };
      entranceFilter.source = { $ne: 'SYNTHETIC_TEST_FIXTURE' };
    }

    const buildingDoc = await BuildingModel.findOne(buildingFilter);
    if (!buildingDoc) {
      const err: CustomError = new Error(`Location not found with ID: ${id}`);
      err.statusCode = 404;
      err.code = AuthErrorCode.NOT_FOUND;
      throw err;
    }

    const entranceDocs = await EntranceModel.find(entranceFilter).exec();

    return {
      building: toBuildingLocation(buildingDoc),
      entrances: entranceDocs.map(toExteriorEntrance),
    };
  }

  /**
   * Get all active map spatial features: buildings, entrances, and pedestrian paths.
   */
  public static async getMapFeatures(): Promise<{
    buildings: BuildingLocation[];
    entrances: ExteriorEntrance[];
    paths: Array<{
      id: string;
      startNodeId: string;
      endNodeId: string;
      geometry: GeoJSONPointCoordinates[];
      distanceMeters: number;
      isAccessible: boolean;
      surfaceType: string;
      speedMetersPerSecond?: number;
      verificationStatus: LocationVerificationStatus;
      source: string;
      sourceReference?: string;
      isActive: boolean;
    }>;
    gates: CampusGateFeature[];
    campusBoundary: CampusBoundaryFeature | null;
    datasetVersion: string;
  }> {
    const metadata = await CampusMetadataModel.findOne({ key: 'active' }).lean().exec();
    const excludeSynthetic = Boolean(metadata) || process.env.NODE_ENV !== 'test';

    const buildingFilter: Record<string, unknown> = {
      isActive: true,
      needsReview: { $ne: true },
    };
    const baseFilter: Record<string, unknown> = { isActive: true };

    if (excludeSynthetic) {
      buildingFilter.source = { $ne: 'SYNTHETIC_TEST_FIXTURE' };
      baseFilter.source = { $ne: 'SYNTHETIC_TEST_FIXTURE' };
    }

    const [buildingDocs, entranceDocs, edgeDocs] = await Promise.all([
      BuildingModel.find(buildingFilter).exec(),
      EntranceModel.find(baseFilter).exec(),
      PedestrianEdgeModel.find(baseFilter).exec(),
    ]);

    return {
      buildings: buildingDocs.map(toBuildingLocation),
      entrances: entranceDocs.map(toExteriorEntrance),
      paths: edgeDocs.map((e) => ({
        id: e.id,
        startNodeId: e.startNodeId,
        endNodeId: e.endNodeId,
        geometry: e.geometry as GeoJSONPointCoordinates[],
        distanceMeters: e.distanceMeters,
        isAccessible: e.isAccessible,
        surfaceType: e.surfaceType,
        speedMetersPerSecond: e.speedMetersPerSecond,
        verificationStatus: e.verificationStatus,
        source: e.source,
        sourceReference: e.sourceReference,
        isActive: e.isActive,
      })),
      gates: (metadata?.gates as CampusGateFeature[]) ?? [],
      campusBoundary: (metadata?.campusBoundary as CampusBoundaryFeature | null) ?? null,
      datasetVersion: metadata?.datasetVersion ?? 'unversioned',
    };
  }

  /**
   * Loads active pedestrian graph network from database.
   */
  public static async loadGraphNetwork(): Promise<PedestrianGraphNetwork> {
    const excludeSynthetic = await this.hasCanonicalGisMetadata();
    const filter: Record<string, unknown> = { isActive: true };
    if (excludeSynthetic) {
      filter.source = { $ne: 'SYNTHETIC_TEST_FIXTURE' };
    }

    const nodeDocs = await PedestrianNodeModel.find(filter).exec();
    const edgeDocs = await PedestrianEdgeModel.find(filter).exec();

    const graph = new PedestrianGraphNetwork();

    for (const nDoc of nodeDocs) {
      if (nDoc.verificationStatus !== LocationVerificationStatus.DEPRECATED) {
        graph.addNode({
          id: nDoc.id,
          coordinates: nDoc.coordinates as GeoJSONPointCoordinates,
          connectedEdgeIds: nDoc.connectedEdgeIds,
          associatedEntranceId: nDoc.associatedEntranceId,
          associatedBuildingId: nDoc.associatedBuildingId,
          verificationStatus: nDoc.verificationStatus,
          source: nDoc.source,
          sourceReference: nDoc.sourceReference,
          isActive: nDoc.isActive,
        });
      }
    }

    for (const eDoc of edgeDocs) {
      if (eDoc.verificationStatus !== LocationVerificationStatus.DEPRECATED) {
        graph.addEdge({
          id: eDoc.id,
          startNodeId: eDoc.startNodeId,
          endNodeId: eDoc.endNodeId,
          geometry: eDoc.geometry as GeoJSONPointCoordinates[],
          distanceMeters: eDoc.distanceMeters,
          isAccessible: eDoc.isAccessible,
          surfaceType: eDoc.surfaceType,
          speedMetersPerSecond: eDoc.speedMetersPerSecond,
          verificationStatus: eDoc.verificationStatus,
          source: eDoc.source,
          sourceReference: eDoc.sourceReference,
          isActive: eDoc.isActive,
        });
      }
    }

    return graph;
  }

  /**
   * Calculates a pedestrian route between origin coordinates and destination location.
   * Uses pedestrian graph A* pathfinding and selects best entrance based on route cost.
   */
  public static async calculateRoute(
    dto: CalculateRouteRequestDto,
    graphInput?: PedestrianGraphNetwork,
  ): Promise<{
    result: PathfindingResult;
    destinationEntrance: ExteriorEntrance;
    building: BuildingLocation;
  }> {
    const { origin, destination, options } = dto;
    const requireAccessible = options?.requireAccessible ?? false;
    const allowUnverified = options?.allowUnverified ?? false;

    // Fetch target building location
    const { building, entrances } = await this.getLocationById(destination.locationId);

    // Reject unverified destination if allowUnverified is false
    if (!allowUnverified && building.verificationStatus === LocationVerificationStatus.UNVERIFIED) {
      const err: CustomError = new Error(
        'Unverified campus locations cannot be used as production navigation destinations.',
      );
      err.statusCode = 400;
      err.code = AuthErrorCode.UNVERIFIED_DATA_REJECTED;
      throw err;
    }

    // Load graph network if not passed explicitly
    const graph = graphInput || (await this.loadGraphNetwork());

    // Resolve origin node
    let originNodeId: string | null = null;
    if (origin.entityId && graph.nodes.has(origin.entityId)) {
      originNodeId = origin.entityId;
    } else {
      const nearest = graph.findNearestNode(origin.coordinates, {
        maxDistanceMeters: 200,
        requireAccessible,
        allowUnverified,
      });
      if (nearest) {
        originNodeId = nearest.id;
      }
    }

    if (!originNodeId) {
      const err: CustomError = new Error(
        'No valid origin pedestrian network node found near specified origin coordinates.',
      );
      err.statusCode = 400;
      err.code = AuthErrorCode.INVALID_ORIGIN;
      throw err;
    }

    // Resolve target entrance
    let selectedEntrance: ExteriorEntrance | null = null;
    let pathResult: PathfindingResult | null = null;

    if (destination.entranceId) {
      // Explicit entrance target
      selectedEntrance = entrances.find((e) => e.id === destination.entranceId) || null;
      if (!selectedEntrance) {
        const err: CustomError = new Error(
          `Specified entrance ID ${destination.entranceId} does not exist for location ${building.id}`,
        );
        err.statusCode = 400;
        err.code = AuthErrorCode.NOT_FOUND;
        throw err;
      }

      // Find node for explicit entrance
      let targetNodeId: string | null = null;
      for (const node of graph.nodes.values()) {
        if (node.associatedEntranceId === selectedEntrance.id) {
          targetNodeId = node.id;
          break;
        }
      }
      if (!targetNodeId) {
        const nearest = graph.findNearestNode(selectedEntrance.coordinates, {
          maxDistanceMeters: 50,
          requireAccessible,
          allowUnverified,
        });
        if (nearest) targetNodeId = nearest.id;
      }

      if (targetNodeId) {
        pathResult = AStarPathfinder.findPath(graph, originNodeId, targetNodeId, {
          requireAccessible,
          allowUnverified,
        });
      }
    } else {
      // Select best entrance based on pedestrian graph route cost
      const selection = EntranceSelector.selectBestEntrance(
        graph,
        originNodeId,
        building,
        entrances,
        { requireAccessible, allowUnverified },
      );

      if (selection) {
        selectedEntrance = selection.selectedEntrance;
        pathResult = selection.bestRoute;
      }
    }

    if (!selectedEntrance || !pathResult || pathResult.status !== 'SUCCESS') {
      const errStatus = pathResult?.status || 'NO_ROUTE_FOUND';
      const errMsg =
        errStatus === 'NO_ACCESSIBLE_ROUTE_FOUND'
          ? 'No accessible pedestrian route exists to destination.'
          : 'No valid pedestrian route found to destination.';

      const err: CustomError = new Error(errMsg);
      err.statusCode = 400;
      err.code = errStatus as unknown as AuthErrorCode;
      throw err;
    }

    return {
      result: pathResult,
      destinationEntrance: selectedEntrance,
      building,
    };
  }
}
