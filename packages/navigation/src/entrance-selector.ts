import { ExteriorEntrance, BuildingLocation, LocationVerificationStatus } from '@campusnav/shared';
import { PedestrianGraphNetwork } from './graph.js';
import { AStarPathfinder, PathfindingResult } from './pathfinder.js';

export interface EntranceSelectionResult {
  selectedEntrance: ExteriorEntrance;
  bestRoute: PathfindingResult;
}

export class EntranceSelector {
  /**
   * Selects the optimal building entrance based on lowest pedestrian graph route cost (shortest path distance),
   * rather than naive straight-line distance.
   */
  public static selectBestEntrance(
    graph: PedestrianGraphNetwork,
    originNodeId: string,
    building: BuildingLocation,
    entrances: ExteriorEntrance[],
    options?: { requireAccessible?: boolean; allowUnverified?: boolean },
  ): EntranceSelectionResult | null {
    const requireAccessible = options?.requireAccessible ?? false;
    const allowUnverified = options?.allowUnverified ?? false;

    // Filter valid candidate entrances
    const validEntrances = entrances.filter((ent) => {
      if (ent.buildingId !== building.id || ent.isActive === false) return false;
      if (ent.verificationStatus === LocationVerificationStatus.DEPRECATED) return false;
      if (!allowUnverified && ent.verificationStatus === LocationVerificationStatus.UNVERIFIED) {
        return false;
      }
      if (requireAccessible && !ent.isAccessibilityCompatible) return false;
      return true;
    });

    if (validEntrances.length === 0) {
      return null;
    }

    let bestSelection: EntranceSelectionResult | null = null;
    let minCost = Infinity;

    for (const entrance of validEntrances) {
      // Find node associated with entrance
      let entranceNodeId: string | null = null;
      for (const node of graph.nodes.values()) {
        if (node.associatedEntranceId === entrance.id) {
          entranceNodeId = node.id;
          break;
        }
      }

      // If no explicit node association, find nearest node to entrance coordinates
      if (!entranceNodeId) {
        const nearest = graph.findNearestNode(entrance.coordinates, {
          maxDistanceMeters: 50,
          requireAccessible,
          allowUnverified,
        });
        if (nearest) {
          entranceNodeId = nearest.id;
        }
      }

      if (!entranceNodeId) continue;

      // Calculate pedestrian route to candidate entrance
      const route = AStarPathfinder.findPath(graph, originNodeId, entranceNodeId, {
        requireAccessible,
        allowUnverified,
      });

      if (route.status === 'SUCCESS' && route.totalDistanceMeters < minCost) {
        minCost = route.totalDistanceMeters;
        bestSelection = {
          selectedEntrance: entrance,
          bestRoute: route,
        };
      }
    }

    return bestSelection;
  }
}
