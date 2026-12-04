import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  CampusRouteRequestDto,
  CampusRouteResponseDto,
  CampusRouteResult,
  RouteLeg,
  RouteStatus,
  RoutingProfile,
  UserRole,
} from '@campusnav/shared';
import {
  CharusatPlanarGraph,
  CharusatAStarRouter,
  ManeuverGenerator,
  OriginSnapper,
  EntranceRegistry,
  PlanarNode,
} from '@campusnav/navigation';
import { config } from '../config/index.js';
import { TokenPayload } from '../utils/jwt.utils.js';
import { logger } from '../utils/logger.js';
import { CustomError } from '../middlewares/error.middleware.js';

import { fileURLToPath } from 'node:url';

function resolveWorkspacePath(relativePath: string): string {
  // 1. Direct from process.cwd()
  let candidate = path.resolve(process.cwd(), relativePath);
  if (fs.existsSync(candidate)) return candidate;

  // 2. Search upward from process.cwd()
  let dir = process.cwd();
  for (let i = 0; i < 5; i++) {
    candidate = path.resolve(dir, relativePath);
    if (fs.existsSync(candidate)) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }

  // 3. Search upward from file directory
  try {
    const fileDir = path.dirname(fileURLToPath(import.meta.url));
    dir = fileDir;
    for (let i = 0; i < 6; i++) {
      candidate = path.resolve(dir, relativePath);
      if (fs.existsSync(candidate)) return candidate;
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
  } catch {
    // ignore
  }

  return path.resolve(process.cwd(), relativePath);
}

export class CampusRoutingService {
  private static graphInstance: CharusatPlanarGraph | null = null;
  private static routerInstance: CharusatAStarRouter | null = null;
  private static entranceRegistryInstance: EntranceRegistry | null = null;

  // Test fixture overrides
  private static testGraph: CharusatPlanarGraph | null = null;
  private static testRouter: CharusatAStarRouter | null = null;
  private static testRegistry: EntranceRegistry | null = null;

  /**
   * Initializes and validates the production CHARUSAT planar routing graph and entrance registry.
   * Fails fast if graph files are corrupted or missing.
   */
  public static init(): { graph: CharusatPlanarGraph; registry: EntranceRegistry } {
    if (this.graphInstance && this.entranceRegistryInstance && this.routerInstance) {
      return { graph: this.graphInstance, registry: this.entranceRegistryInstance };
    }

    const nodesPath = resolveWorkspacePath(config.ROUTING_GRAPH_NODES_PATH);
    const edgesPath = resolveWorkspacePath(config.ROUTING_GRAPH_EDGES_PATH);
    const registryPath = resolveWorkspacePath(config.ROUTING_ENTRANCE_REGISTRY_PATH);

    // Validate navigation configuration parameters
    const maxSnapDist =
      config.NAVIGATION_MAX_ORIGIN_SNAP_DISTANCE_M ?? config.ROUTING_MAX_SNAP_DISTANCE_METERS;
    if (typeof maxSnapDist !== 'number' || maxSnapDist <= 0) {
      throw new Error(
        'Critical routing configuration: NAVIGATION_MAX_ORIGIN_SNAP_DISTANCE_M must be positive.',
      );
    }
    const maxLiveGps = config.NAVIGATION_MAX_LIVE_GPS_ACCURACY_M;
    if (typeof maxLiveGps !== 'number' || maxLiveGps <= 0) {
      throw new Error(
        'Critical routing configuration: NAVIGATION_MAX_LIVE_GPS_ACCURACY_M must be positive.',
      );
    }

    // Fail-fast security check: unverified CAD routing must never be enabled in production
    if (config.NODE_ENV === 'production' && config.ROUTING_ENABLE_DEBUG_PROFILE) {
      throw new Error(
        'Critical security violation: ROUTING_ENABLE_DEBUG_PROFILE cannot be true in production. Unverified CAD routing is strictly prohibited in production.',
      );
    }

    if (!fs.existsSync(nodesPath)) {
      throw new Error(`Critical routing graph nodes file not found at: ${nodesPath}`);
    }
    if (!fs.existsSync(edgesPath)) {
      throw new Error(`Critical routing graph edges file not found at: ${edgesPath}`);
    }
    if (!fs.existsSync(registryPath)) {
      throw new Error(`Critical entrance registry file not found at: ${registryPath}`);
    }

    try {
      const nodesRaw = JSON.parse(fs.readFileSync(nodesPath, 'utf8'));
      const edgesRaw = JSON.parse(fs.readFileSync(edgesPath, 'utf8'));
      const registryRaw = JSON.parse(fs.readFileSync(registryPath, 'utf8'));

      const graph = CharusatPlanarGraph.fromFeatures(nodesRaw.features, edgesRaw.features);
      const registry = EntranceRegistry.fromJson(registryRaw);
      const router = new CharusatAStarRouter(graph);

      this.graphInstance = graph;
      this.entranceRegistryInstance = registry;
      this.routerInstance = router;

      logger.info(
        `[CampusRoutingService] Initialized production planar graph: ${graph.totalNodes} nodes, ${graph.totalEdges} edges, ${registry.getAllFacilities().length} facilities.`,
      );

      return { graph, registry };
    } catch (error: unknown) {
      logger.error(
        '[CampusRoutingService] Failed to load production routing graph or entrance registry:',
        error,
      );
      throw error;
    }
  }

  /**
   * Allows injecting explicit synthetic test fixtures for integration tests without altering production datasets.
   */
  public static setTestEnvironment(graph?: CharusatPlanarGraph, registry?: EntranceRegistry): void {
    if (graph) {
      this.testGraph = graph;
      this.testRouter = new CharusatAStarRouter(graph);
    }
    if (registry) {
      this.testRegistry = registry;
    }
  }

  public static resetTestEnvironment(): void {
    this.testGraph = null;
    this.testRouter = null;
    this.testRegistry = null;
  }

  private static getGraph(): CharusatPlanarGraph {
    if (this.testGraph) return this.testGraph;
    if (!this.graphInstance) {
      this.init();
    }
    return this.graphInstance!;
  }

  private static getRouter(): CharusatAStarRouter {
    if (this.testRouter) return this.testRouter;
    if (!this.routerInstance) {
      this.init();
    }
    return this.routerInstance!;
  }

  private static getRegistry(): EntranceRegistry {
    if (this.testRegistry) return this.testRegistry;
    if (!this.entranceRegistryInstance) {
      this.init();
    }
    return this.entranceRegistryInstance!;
  }

  /**
   * Main pedestrian route calculation service entrypoint.
   */
  public static routeCampus(
    dto: CampusRouteRequestDto,
    user?: TokenPayload,
  ): CampusRouteResponseDto {
    const timestamp = new Date().toISOString();

    // 1. Authorization: Require authenticated student or admin
    if (!user) {
      const err: CustomError = new Error('Authentication required for live campus navigation.');
      err.statusCode = 401;
      throw err;
    }

    if (user.role !== UserRole.STUDENT && user.role !== UserRole.ADMIN) {
      const err: CustomError = new Error(
        'Access forbidden: only registered students and administrators may request live navigation.',
      );
      err.statusCode = 403;
      throw err;
    }

    const graph = this.getGraph();
    const router = this.getRouter();
    const registry = this.getRegistry();

    // Config-driven walking speed. If omitted or <= 0, ETA will be omitted from response.
    const walkingSpeed = config.NAVIGATION_WALKING_SPEED_MPS ?? config.ROUTING_WALKING_SPEED_MPS;
    const hasApprovedSpeed = typeof walkingSpeed === 'number' && walkingSpeed > 0;

    // Config-driven origin snap and live GPS accuracy limits
    const maxSnapDist =
      config.NAVIGATION_MAX_ORIGIN_SNAP_DISTANCE_M ??
      config.ROUTING_MAX_SNAP_DISTANCE_METERS ??
      150.0;
    const maxLiveGps = config.NAVIGATION_MAX_LIVE_GPS_ACCURACY_M ?? 30.0;

    // 2. Resolve Origin
    let originNodeId: string | null = null;
    let snappedOriginRecord: ReturnType<typeof OriginSnapper.snapOrigin> | null = null;

    if (dto.origin.type === 'GPS') {
      if (dto.origin.latitude === undefined || dto.origin.longitude === undefined) {
        return {
          success: false,
          status: RouteStatus.INVALID_ORIGIN,
          navigationAvailable: false,
          message: 'GPS origin requires valid latitude and longitude parameters.',
          timestamp,
        };
      }

      snappedOriginRecord = OriginSnapper.snapOrigin(
        graph,
        dto.origin.latitude,
        dto.origin.longitude,
        dto.origin.accuracyMeters,
        maxSnapDist,
        maxLiveGps,
        1,
      );

      if (!snappedOriginRecord.success) {
        return {
          success: false,
          status: snappedOriginRecord.status,
          navigationAvailable: false,
          message: snappedOriginRecord.message,
          timestamp,
        };
      }

      originNodeId = snappedOriginRecord.originGraphNodeId!;
    } else if (dto.origin.type === 'GRAPH_NODE') {
      const nid = dto.origin.nodeId;
      if (!nid || !graph.getNode(nid)) {
        return {
          success: false,
          status: RouteStatus.INVALID_ORIGIN,
          navigationAvailable: false,
          message: `Specified origin graph node '${nid}' does not exist in network.`,
          timestamp,
        };
      }
      originNodeId = nid;
    } else if (dto.origin.type === 'GATE') {
      const gid = dto.origin.gateId || dto.origin.nodeId;
      // Public gate policy: students must only use GATE-01 as external public entrance
      if ((gid === 'GATE-02' || gid === 'PLANAR-NODE-GATE-02') && user.role !== UserRole.ADMIN) {
        return {
          success: false,
          status: RouteStatus.INVALID_ORIGIN,
          navigationAvailable: false,
          message:
            'GATE-02 is an internal service gate and cannot be used as an external public entrance. Public campus ingress must use GATE-01 (Main Entrance Gate).',
          timestamp,
        };
      }

      let foundNode: PlanarNode | null = null;
      for (const n of graph.nodes.values()) {
        if (n.gateId === gid || n.nodeId === gid) {
          foundNode = n;
          break;
        }
      }
      if (!foundNode) {
        return {
          success: false,
          status: RouteStatus.INVALID_ORIGIN,
          navigationAvailable: false,
          message: `Campus gate '${gid}' could not be resolved to a pedestrian graph node.`,
          timestamp,
        };
      }
      originNodeId = foundNode.nodeId;
    } else {
      return {
        success: false,
        status: RouteStatus.INVALID_ORIGIN,
        navigationAvailable: false,
        message: `Origin type '${dto.origin.type}' is not supported.`,
        timestamp,
      };
    }

    // 3. Resolve Destination
    let destinationNodeId: string | null = null;
    let targetFacilityId: string | undefined;
    let verifiedEntranceId: string | undefined;
    let isApproachGuidance = false;
    let isOuterWaypointGuidance = false;

    if (dto.destination.type === 'FACILITY') {
      const fid = dto.destination.facilityId;
      if (!fid) {
        return {
          success: false,
          status: RouteStatus.INVALID_DESTINATION,
          navigationAvailable: false,
          message: 'Destination type FACILITY requires a valid facilityId.',
          timestamp,
        };
      }

      targetFacilityId = fid;
      const verificationCheck = registry.verifyFacilityDestination(fid);

      if (!verificationCheck.validFacility) {
        return {
          success: false,
          status: RouteStatus.INVALID_DESTINATION,
          navigationAvailable: false,
          facilityId: fid,
          message: verificationCheck.message,
          timestamp,
        };
      }

      // If facility is unreachable (e.g. BLOCKED_NO_TRACEABLE_PATH or unverified doorway in legacy mode)
      if (!verificationCheck.isReachable) {
        logger.info(`[CampusRoutingService] Rejected unreachable or unverified facility destination: ${fid}`);
        return {
          success: verificationCheck.status === RouteStatus.DESTINATION_ENTRANCE_UNVERIFIED,
          status: verificationCheck.status,
          navigationAvailable: false,
          facilityId: fid,
          message: verificationCheck.message,
          timestamp,
        };
      }

      destinationNodeId = verificationCheck.targetGraphNodeId!;
      verifiedEntranceId = verificationCheck.verifiedEntranceId;
      isApproachGuidance = Boolean(verificationCheck.isApproachOnly);
      isOuterWaypointGuidance = Boolean(verificationCheck.isOuterWaypointOnly);
    } else if (dto.destination.type === 'GRAPH_NODE') {
      // PRODUCTION DESTINATION SAFETY: Students must not bypass unverified doors using GRAPH_NODE
      const isAdmin = user.role === UserRole.ADMIN;
      const isDiagnosticAllowed =
        isAdmin ||
        this.testGraph !== null ||
        (config.NODE_ENV !== 'production' && config.ROUTING_ENABLE_DEBUG_PROFILE);

      if (!isDiagnosticAllowed) {
        return {
          success: false,
          status: RouteStatus.INVALID_DESTINATION,
          navigationAvailable: false,
          message:
            'Direct graph-node routing is restricted to administrative diagnostics. Students must navigate to a verified facility.',
          timestamp,
        };
      }

      const nid = dto.destination.nodeId;
      if (!nid || !graph.getNode(nid)) {
        return {
          success: false,
          status: RouteStatus.INVALID_DESTINATION,
          navigationAvailable: false,
          message: `Specified destination graph node '${nid}' does not exist in network.`,
          timestamp,
        };
      }
      destinationNodeId = nid;
    } else {
      return {
        success: false,
        status: RouteStatus.INVALID_DESTINATION,
        navigationAvailable: false,
        message: `Destination type '${dto.destination.type}' is not supported.`,
        timestamp,
      };
    }

    // 4. Select Routing Profile
    // Production student routing MUST NOT enable unverified CAD corridors.
    let profile: RoutingProfile;
    if (dto.accessibilityMode) {
      profile = RoutingProfile.ACCESSIBLE;
    } else if (
      dto.routingMode === 'DEFAULT' &&
      config.NODE_ENV !== 'production' &&
      config.ROUTING_ENABLE_DEBUG_PROFILE &&
      user.role === UserRole.ADMIN
    ) {
      profile = RoutingProfile.DEFAULT;
    } else {
      profile = RoutingProfile.VERIFIED_ONLY;
    }

    // 5. Calculate Route using A*
    let route = router.findRoute(originNodeId, destinationNodeId, profile);

    // Controlled Zero-Survey Integration: If verified-only route does not exist, but destination is an
    // authorized facility approach or outer waypoint, evaluate official architectural CAD corridors
    if (
      route.status !== RouteStatus.ROUTE_FOUND &&
      !dto.accessibilityMode &&
      (isApproachGuidance || isOuterWaypointGuidance)
    ) {
      const fallbackRoute = router.findRoute(
        originNodeId,
        destinationNodeId,
        RoutingProfile.DEFAULT,
      );
      if (fallbackRoute.status === RouteStatus.ROUTE_FOUND) {
        route = fallbackRoute;
      }
    }

    if (route.status !== RouteStatus.ROUTE_FOUND) {
      const reasonMsg = (route.metadata['reason'] ||
        route.metadata['error'] ||
        'No walkable pedestrian route found between origin and destination.') as string;

      logger.info(
        `[CampusRoutingService] Route failed: status=${route.status}, originNode=${originNodeId}, destNode=${destinationNodeId}, profile=${profile}`,
      );

      return {
        success: true,
        status: route.status,
        navigationAvailable: false,
        message: reasonMsg,
        timestamp,
      };
    }

    // 6. Build Legs, Maneuvers, and ETA (omitted if walking speed is not configured)
    const legs: RouteLeg[] = route.edges.map((e) => ({
      fromNodeId: e.fromNode,
      toNodeId: e.toNode,
      edgeId: e.edgeId,
      distanceMeters: e.distanceMeters,
      durationSeconds: hasApprovedSpeed ? Math.round(e.distanceMeters / walkingSpeed!) : undefined,
      isAccessible: e.accessibility === 'ACCESSIBLE',
      surfaceType: e.class || 'footway',
      geometry: e.geometry.coordinates,
    }));

    const maneuvers = ManeuverGenerator.generateManeuvers(
      route.geometry.coordinates,
      hasApprovedSpeed ? walkingSpeed : undefined,
    );
    const estimatedDurationSeconds = hasApprovedSpeed
      ? Math.round(route.distanceMeters / walkingSpeed!)
      : undefined;
    const destNode = graph.getNode(destinationNodeId)!;

    const result: CampusRouteResult = {
      routeId: crypto.randomUUID(),
      status: RouteStatus.ROUTE_FOUND,
      origin: {
        type: dto.origin.type,
        requestedCoordinates: snappedOriginRecord?.originRequested,
        snappedCoordinates: snappedOriginRecord?.originSnapped,
        snapDistanceMeters: snappedOriginRecord?.originSnapDistanceMeters,
        graphNodeId: originNodeId,
        accuracyMeters: dto.origin.accuracyMeters,
      },
      destination: {
        type: dto.destination.type,
        facilityId: targetFacilityId,
        entranceId: verifiedEntranceId,
        graphNodeId: destinationNodeId,
        coordinates: destNode.coordinates,
      },
      graphComponentId: destNode.componentId,
      distanceMeters: route.distanceMeters,
      estimatedDurationSeconds,
      geometry: route.geometry,
      legs,
      maneuvers,
      warnings: [
        ...(route.unverifiedCadUsed
          ? ['Route traverses official CAD corridors not yet surveyed on ground.']
          : []),
        ...(isOuterWaypointGuidance
          ? [
              'ZONAL PROMENADE WAYPOINT ONLY: Route terminates at Central Vista outer promenade (118.8m from IIIM building). This is NOT a building entrance or facade arrival.',
            ]
          : []),
        ...(isApproachGuidance
          ? [
              'OUTDOOR APPROACH GUIDANCE ONLY: Route terminates at nearest walkable approach point. Exact physical entrance is unverified on ground; door-to-door navigation is not authorized.',
            ]
          : []),
      ],
      verification: {
        originVerified: true,
        destinationVerified: Boolean(verifiedEntranceId),
        networkVerified: !route.unverifiedCadUsed,
        datasetVersion: graph.version,
        unverifiedCadUsed: route.unverifiedCadUsed,
      },
      accessibility: {
        isWheelchairAccessible: profile === RoutingProfile.ACCESSIBLE,
        mode: dto.accessibilityMode ? 'ACCESSIBLE' : 'STANDARD',
      },
      routingDataVersion: graph.version,
      routingEngineVersion: '1.0.0',
    };

    // PRIVACY NOTICE: Log only metrics and topology identifiers. Never log raw GPS coords.
    logger.info(
      `[CampusRoutingService] Route calculated: routeId=${result.routeId}, originNode=${originNodeId}, destNode=${destinationNodeId}, distance=${result.distanceMeters}m, duration=${result.estimatedDurationSeconds ?? 'none'}s, legs=${legs.length}, maneuvers=${maneuvers.length}`,
    );

    return {
      success: true,
      status: RouteStatus.ROUTE_FOUND,
      navigationAvailable: true,
      route: result,
      timestamp,
    };
  }
}
