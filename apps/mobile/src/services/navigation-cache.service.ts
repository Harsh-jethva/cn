import * as SQLite from 'expo-sqlite';
import { OriginSource } from '@campusnav/shared';
import { NAVIGATION_THRESHOLDS } from '../config/navigation-thresholds';
import {
  CalculateRouteParams,
  CampusMapFeaturesData,
  ConditionalMapFeaturesResult,
  fetchCampusMapFeaturesWithEtag,
  RouteResponseData,
} from './navigation.api';

export interface LoadedCampusFeaturesResult {
  features: CampusMapFeaturesData;
  fromOfflineCache: boolean;
  isNotModified: boolean;
}

export interface CachedFeaturesRecord {
  datasetVersion: string;
  etag: string;
  features: CampusMapFeaturesData;
  cachedAt: string;
}

export interface CachedRouteRecord {
  cacheKey: string;
  originType: string;
  originSource: string;
  destinationId: string;
  requireAccessible: number;
  payload: string;
  createdAt: string;
  expiresAt: string;
}

interface RawFeaturesRow {
  datasetVersion: string;
  etag: string;
  payload: string;
  cachedAt: string;
}

/**
 * Offline cache service for static campus spatial features (keyed by datasetVersion)
 * and explicitly manual-origin (Gate / Building / Graph-Node) pedestrian routes.
 *
 * ZERO-TRACE PRIVACY POLICY:
 * - Routes whose origin came from LIVE GPS are NEVER written to SQLite or disk.
 * - Live GPS coordinates stay strictly in RAM.
 * - Zero console logging occurs inside this service.
 */
export class NavigationCacheService {
  private db: SQLite.SQLiteDatabase | null = null;
  private isNativeAvailable = true;
  private memoryFeaturesCache: CachedFeaturesRecord | null = null;
  private memoryRouteCache: Map<string, CachedRouteRecord> = new Map();

  public static isGpsOriginRoute(
    params: Pick<
      CalculateRouteParams,
      | 'originType'
      | 'originSource'
      | 'originGateId'
      | 'originEntityId'
      | 'originNodeId'
      | 'originAccuracyMeters'
    >,
    routeData?: RouteResponseData | null,
  ): boolean {
    if (
      params.originType === 'GPS' ||
      params.originSource === OriginSource.LIVE_GPS ||
      typeof params.originAccuracyMeters === 'number'
    ) {
      return true;
    }

    const isExplicitBuildingPick =
      params.originSource === OriginSource.MANUAL_VENUE &&
      Boolean(params.originEntityId);

    if (routeData?.route?.origin?.type === 'GPS' && !isExplicitBuildingPick) {
      return true;
    }

    const hasExplicitManualOrigin =
      params.originType === 'GATE' ||
      params.originType === 'GRAPH_NODE' ||
      Boolean(params.originGateId) ||
      Boolean(params.originNodeId) ||
      isExplicitBuildingPick ||
      params.originSource === OriginSource.MANUAL_ENTRANCE ||
      params.originSource === OriginSource.MANUAL_NETWORK_NODE;

    return !hasExplicitManualOrigin;
  }

  public static buildManualRouteCacheKey(
    params: Pick<
      CalculateRouteParams,
      | 'originType'
      | 'originGateId'
      | 'originEntityId'
      | 'originNodeId'
      | 'destinationLocationId'
      | 'destinationEntranceId'
      | 'requireAccessible'
    >,
  ): string {
    const originKind = params.originGateId || params.originType === 'GATE'
      ? 'GATE'
      : params.originNodeId || params.originType === 'GRAPH_NODE'
        ? 'GRAPH_NODE'
        : 'MANUAL_VENUE';
    const originRef = params.originGateId || params.originNodeId || params.originEntityId || 'UNKNOWN';
    const destId = params.destinationLocationId;
    const entId = params.destinationEntranceId || '';
    const accessibleFlag = params.requireAccessible ? '1' : '0';
    return `${originKind}:${originRef}:${destId}:${entId}:${accessibleFlag}`;
  }

  public async initializeDatabase(): Promise<void> {
    try {
      if (typeof SQLite.openDatabaseAsync === 'function') {
        const openedDb = await SQLite.openDatabaseAsync('campusnav_nav_cache.db');
        if (!openedDb) {
          this.isNativeAvailable = false;
          return;
        }
        this.db = openedDb;
        await this.db.execAsync(`
          PRAGMA journal_mode = WAL;
          CREATE TABLE IF NOT EXISTS campus_features_cache (
            datasetVersion TEXT PRIMARY KEY NOT NULL,
            etag TEXT NOT NULL,
            payload TEXT NOT NULL,
            cachedAt TEXT NOT NULL
          );
          CREATE TABLE IF NOT EXISTS cached_manual_route (
            cacheKey TEXT PRIMARY KEY NOT NULL,
            originType TEXT NOT NULL,
            originSource TEXT NOT NULL,
            destinationId TEXT NOT NULL,
            requireAccessible INTEGER NOT NULL,
            payload TEXT NOT NULL,
            createdAt TEXT NOT NULL,
            expiresAt TEXT NOT NULL
          );
        `);
      } else {
        this.isNativeAvailable = false;
      }
    } catch {
      this.isNativeAvailable = false;
    }
  }

  private async ensureDb(): Promise<void> {
    if (!this.db && this.isNativeAvailable) {
      await this.initializeDatabase();
    }
  }

  public async saveFeaturesDataset(
    features: CampusMapFeaturesData,
    etag?: string,
    nowMs: number = Date.now(),
  ): Promise<string> {
    await this.ensureDb();
    const datasetVersion = features.datasetVersion?.trim() || 'unversioned';
    const resolvedEtag = etag?.trim() || `"${datasetVersion}"`;
    const cachedAt = new Date(nowMs).toISOString();

    if (this.db && this.isNativeAvailable) {
      const payloadJson = JSON.stringify(features);
      await this.db.runAsync(
        `DELETE FROM campus_features_cache WHERE datasetVersion != ?;`,
        [datasetVersion],
      );
      await this.db.runAsync(
        `INSERT INTO campus_features_cache (datasetVersion, etag, payload, cachedAt)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(datasetVersion) DO UPDATE SET
           etag = excluded.etag,
           payload = excluded.payload,
           cachedAt = excluded.cachedAt;`,
        [datasetVersion, resolvedEtag, payloadJson, cachedAt],
      );
    } else {
      this.memoryFeaturesCache = {
        datasetVersion,
        etag: resolvedEtag,
        features,
        cachedAt,
      };
    }

    return datasetVersion;
  }

  public async getLatestCachedFeatures(): Promise<CachedFeaturesRecord | null> {
    await this.ensureDb();
    if (this.db && this.isNativeAvailable) {
      const row = await this.db.getFirstAsync<RawFeaturesRow>(
        `SELECT datasetVersion, etag, payload, cachedAt
         FROM campus_features_cache
         ORDER BY cachedAt DESC
         LIMIT 1;`,
      );
      if (!row) return null;
      return {
        datasetVersion: row.datasetVersion,
        etag: row.etag,
        features: JSON.parse(row.payload) as CampusMapFeaturesData,
        cachedAt: row.cachedAt,
      };
    }

    return this.memoryFeaturesCache;
  }

  /**
   * Conditional ETag fetch with versioned SQLite caching and offline fallback.
   */
  public async loadCampusFeaturesCachedFirst(
    fetcher: (etag?: string) => Promise<ConditionalMapFeaturesResult> = fetchCampusMapFeaturesWithEtag,
  ): Promise<LoadedCampusFeaturesResult> {
    const cached = await this.getLatestCachedFeatures();
    try {
      const result = await fetcher(cached?.etag);
      if (result.status === 'NOT_MODIFIED' && cached) {
        return {
          features: cached.features,
          fromOfflineCache: false,
          isNotModified: true,
        };
      }
      if (result.status === 'UPDATED') {
        await this.saveFeaturesDataset(result.data, result.etag);
        return {
          features: result.data,
          fromOfflineCache: false,
          isNotModified: false,
        };
      }
      const fresh = await fetcher(undefined);
      if (fresh.status === 'UPDATED') {
        await this.saveFeaturesDataset(fresh.data, fresh.etag);
        return {
          features: fresh.data,
          fromOfflineCache: false,
          isNotModified: false,
        };
      }
      throw new Error('Unable to load campus spatial dataset');
    } catch (err: unknown) {
      if (cached) {
        return {
          features: cached.features,
          fromOfflineCache: true,
          isNotModified: false,
        };
      }
      throw err;
    }
  }

  /**
   * Saves a manually picked (Gate / Building / Graph-Node) route with an expiry TTL.
   * Refuses and performs zero storage writes if the route originated from GPS.
   */
  public async saveManualRoute(
    params: CalculateRouteParams,
    routeData: RouteResponseData,
    ttlMs: number = NAVIGATION_THRESHOLDS.ROUTE_CACHE_TTL_MS,
    nowMs: number = Date.now(),
  ): Promise<boolean> {
    if (NavigationCacheService.isGpsOriginRoute(params, routeData)) {
      return false;
    }

    await this.ensureDb();
    const cacheKey = NavigationCacheService.buildManualRouteCacheKey(params);
    const originType =
      params.originType || (params.originGateId ? 'GATE' : 'MANUAL_VERIFIED_LOCATION');
    const originSource =
      params.originSource || (params.originGateId ? OriginSource.MANUAL_ENTRANCE : OriginSource.MANUAL_VENUE);
    const destinationId = params.destinationLocationId;
    const requireAccessible = params.requireAccessible ? 1 : 0;
    const createdAt = new Date(nowMs).toISOString();
    const expiresAt = new Date(nowMs + ttlMs).toISOString();
    const sanitizedRouteData: RouteResponseData =
      routeData.route.origin.type === 'GPS'
        ? {
            ...routeData,
            route: {
              ...routeData.route,
              origin: {
                type: 'MANUAL_VERIFIED_LOCATION',
                graphNodeId: routeData.route.origin.graphNodeId,
              },
            },
          }
        : routeData;
    const payloadJson = JSON.stringify(sanitizedRouteData);

    if (this.db && this.isNativeAvailable) {
      await this.db.runAsync(
        `INSERT INTO cached_manual_route
           (cacheKey, originType, originSource, destinationId, requireAccessible, payload, createdAt, expiresAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(cacheKey) DO UPDATE SET
           payload = excluded.payload,
           createdAt = excluded.createdAt,
           expiresAt = excluded.expiresAt;`,
        [
          cacheKey,
          originType,
          originSource,
          destinationId,
          requireAccessible,
          payloadJson,
          createdAt,
          expiresAt,
        ],
      );
    } else {
      this.memoryRouteCache.set(cacheKey, {
        cacheKey,
        originType,
        originSource,
        destinationId,
        requireAccessible,
        payload: payloadJson,
        createdAt,
        expiresAt,
      });
    }

    return true;
  }

  public async getCachedManualRoute(
    params: CalculateRouteParams,
    nowMs: number = Date.now(),
  ): Promise<RouteResponseData | null> {
    if (NavigationCacheService.isGpsOriginRoute(params)) {
      return null;
    }

    await this.ensureDb();
    const cacheKey = NavigationCacheService.buildManualRouteCacheKey(params);

    if (this.db && this.isNativeAvailable) {
      const row = await this.db.getFirstAsync<CachedRouteRecord>(
        `SELECT * FROM cached_manual_route WHERE cacheKey = ?;`,
        [cacheKey],
      );
      if (!row) return null;

      if (nowMs > Date.parse(row.expiresAt)) {
        await this.db.runAsync(`DELETE FROM cached_manual_route WHERE cacheKey = ?;`, [cacheKey]);
        return null;
      }

      const parsed = JSON.parse(row.payload) as RouteResponseData;
      if (parsed?.route?.origin?.type === 'GPS') {
        await this.db.runAsync(`DELETE FROM cached_manual_route WHERE cacheKey = ?;`, [cacheKey]);
        return null;
      }
      return parsed;
    }

    const row = this.memoryRouteCache.get(cacheKey);
    if (!row) return null;
    if (nowMs > Date.parse(row.expiresAt)) {
      this.memoryRouteCache.delete(cacheKey);
      return null;
    }
    const parsed = JSON.parse(row.payload) as RouteResponseData;
    if (parsed?.route?.origin?.type === 'GPS') {
      this.memoryRouteCache.delete(cacheKey);
      return null;
    }
    return parsed;
  }

  public async clearCachedRoutes(): Promise<void> {
    await this.ensureDb();
    if (this.db && this.isNativeAvailable) {
      await this.db.runAsync(`DELETE FROM cached_manual_route;`);
    }
    this.memoryRouteCache.clear();
  }

  public async clearAll(): Promise<void> {
    await this.ensureDb();
    if (this.db && this.isNativeAvailable) {
      await this.db.runAsync(`DELETE FROM cached_manual_route;`);
      await this.db.runAsync(`DELETE FROM campus_features_cache;`);
    }
    this.memoryRouteCache.clear();
    this.memoryFeaturesCache = null;
  }

  public resetConnectionForTesting(): void {
    this.db = null;
    this.isNativeAvailable = true;
    this.memoryRouteCache.clear();
    this.memoryFeaturesCache = null;
  }
}

export const navigationCacheService = new NavigationCacheService();
