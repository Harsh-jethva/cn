import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  AppState,
} from 'react-native';
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BuildingLocation,
  CampusBoundaryFeature,
  CampusGateFeature,
  FieldGPSTelemetry,
  PedestrianEdge,
  GPSAccuracyState,
  LocationVerificationStatus,
  OriginSource,
} from '@campusnav/shared';
import { locationService, LocationTelemetryResult } from '../services/location.service';
import {
  CalculateRouteParams,
  getLocationDetails,
  calculatePedestrianRoute,
  RouteResponseData,
} from '../services/navigation.api';
import {
  NavigationCacheService,
  navigationCacheService,
} from '../services/navigation-cache.service';
import { useAuth } from '../state/auth.context';
import { StaticCampusLayers, LayerVisibility } from '../components/map/StaticCampusLayers';
import { ActiveRouteLayer } from '../components/map/ActiveRouteLayer';
import { DestinationSheet, getDestinationNavigationState } from '../components/map/DestinationSheet';
import { MapLegendModal } from '../components/map/MapLegendModal';
import { OriginPickerModal } from '../components/map/OriginPickerModal';
import { LiveGuidanceOverlay } from '../components/map/LiveGuidanceOverlay';
import { resolveOriginParams } from '../components/map/origin-resolver';
import {
  applyRerouteToGuidanceState,
  createInitialGuidanceState,
  LiveGuidanceState,
  stepGuidanceState,
} from '../navigation/live-guidance-engine';

export type MapDataState = 'LOADING' | 'READY' | 'API_ERROR' | 'MAP_PROVIDER_ERROR' | 'EMPTY';

const CHARUSAT_INITIAL_REGION = {
  latitude: 22.5996,
  longitude: 72.8205,
  latitudeDelta: 0.008,
  longitudeDelta: 0.008,
};

interface NavigationScreenProps {
  initialDestinationId?: string | null;
  exitNavigationSignal?: number;
  onClearDestination?: () => void;
  onActiveNavChange?: (isActive: boolean) => void;
  onOpenLocationDetails?: (locationId: string) => void;
}

export const NavigationScreen: React.FC<NavigationScreenProps> = ({
  initialDestinationId,
  exitNavigationSignal = 0,
  onClearDestination,
  onActiveNavChange,
  onOpenLocationDetails,
}) => {
  const { accessToken, accessibilityPreference } = useAuth();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView | null>(null);

  const [mapDataState, setMapDataState] = useState<MapDataState>('LOADING');
  const [mapErrorMessage, setMapErrorMessage] = useState<string | null>(null);

  const [gpsTelemetry, setGpsTelemetry] = useState<LocationTelemetryResult | null>(null);
  const [gpsLoading, setGpsLoading] = useState<boolean>(false);

  // Campus Spatial Features (Static GIS Layers)
  const [locations, setLocations] = useState<BuildingLocation[]>([]);
  const [paths, setPaths] = useState<PedestrianEdge[]>([]);
  const [gates, setGates] = useState<CampusGateFeature[]>([]);
  const [campusBoundary, setCampusBoundary] = useState<CampusBoundaryFeature | null>(null);

  // Selected Destination
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(
    initialDestinationId || null,
  );
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingLocation | null>(null);
  const [selectedEntranceId, setSelectedEntranceId] = useState<string | undefined>(undefined);

  // Origin Picker
  const [originModalVisible, setOriginModalVisible] = useState<boolean>(false);
  const [originPromptMessage, setOriginPromptMessage] = useState<string | null>(null);
  const [selectedOriginBuilding, setSelectedOriginBuilding] = useState<BuildingLocation | null>(
    null,
  );
  const [selectedOriginGate, setSelectedOriginGate] = useState<string | null>(null);

  // Layer Visibility & Legend
  const [legendVisible, setLegendVisible] = useState<boolean>(false);
  const [layerVisibility, setLayerVisibility] = useState<LayerVisibility>({
    boundary: true,
    footprints: true,
    paths: true,
    gates: true,
  });

  // Routing State
  const [requireAccessible, setRequireAccessible] = useState<boolean>(accessibilityPreference);

  useEffect(() => {
    setRequireAccessible(accessibilityPreference);
  }, [accessibilityPreference]);
  const [routeLoading, setRouteLoading] = useState<boolean>(false);
  const [routeData, setRouteData] = useState<RouteResponseData | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [isNavigatingActive, setIsNavigatingActive] = useState<boolean>(false);
  const [guidanceState, setGuidanceState] = useState<LiveGuidanceState | null>(null);
  const [trackingPausedReason, setTrackingPausedReason] = useState<string | null>(null);
  const [rerouteStatusMessage, setRerouteStatusMessage] = useState<string | null>(null);
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null);
  const [appIsForeground, setAppIsForeground] = useState<boolean>(AppState.currentState === 'active');

  const activeRouteRef = useRef<RouteResponseData | null>(null);
  const guidanceRef = useRef<LiveGuidanceState | null>(null);
  const isReroutingRef = useRef<boolean>(false);
  const destinationRef = useRef({ selectedLocationId, selectedEntranceId, requireAccessible });
  const accessTokenRef = useRef<string | null>(accessToken);

  useEffect(() => {
    activeRouteRef.current = routeData;
  }, [routeData]);

  useEffect(() => {
    guidanceRef.current = guidanceState;
  }, [guidanceState]);

  useEffect(() => {
    destinationRef.current = { selectedLocationId, selectedEntranceId, requireAccessible };
  }, [selectedLocationId, selectedEntranceId, requireAccessible]);

  useEffect(() => {
    accessTokenRef.current = accessToken;
  }, [accessToken]);

  useEffect(() => {
    onActiveNavChange?.(isNavigatingActive);
  }, [isNavigatingActive, onActiveNavChange]);

  useEffect(() => {
    if (guidanceState?.hasArrived) {
      navigationCacheService.clearCachedRoutes().catch(() => {});
    }
  }, [guidanceState?.hasArrived]);

  const triggerAutoReroute = useCallback(async (telemetry: FieldGPSTelemetry) => {
    const dest = destinationRef.current;
    if (!dest.selectedLocationId || isReroutingRef.current) {
      return;
    }

    isReroutingRef.current = true;
    setRerouteStatusMessage('Off route — recalculating path...');

    try {
      // Switching to live GPS origin invalidates any previous manual cached route on disk.
      await navigationCacheService.clearCachedRoutes().catch(() => {});

      const res = await calculatePedestrianRoute(
        {
          destinationLocationId: dest.selectedLocationId,
          destinationEntranceId: dest.selectedEntranceId,
          requireAccessible: dest.requireAccessible,
          allowUnverified: false,
          originType: 'GPS',
          originCoordinates: telemetry.coordinates,
          originSource: OriginSource.LIVE_GPS,
          originAccuracyMeters: telemetry.accuracyMeters,
        },
        accessTokenRef.current || undefined,
      );

      // GPS-origin reroutes remain strictly in RAM and are never written to disk.
      activeRouteRef.current = res;
      setRouteData(res);
      const nextGuidance = applyRerouteToGuidanceState(
        guidanceRef.current ?? createInitialGuidanceState(res),
        res,
      );
      guidanceRef.current = nextGuidance;
      setGuidanceState(nextGuidance);
      setRerouteStatusMessage(null);
      setOfflineNotice(null);

      const coords = res.route.geometry?.coordinates?.map(([lon, lat]) => ({
        latitude: lat,
        longitude: lon,
      }));
      if (coords && coords.length > 1) {
        mapRef.current?.fitToCoordinates(coords, {
          edgePadding: { top: 80, right: 50, bottom: 260, left: 50 },
          animated: true,
        });
      }
    } catch {
      setRerouteStatusMessage(
        'Off route — reroute unavailable offline or out of range. Showing last route.',
      );
    } finally {
      isReroutingRef.current = false;
    }
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      const isActive = nextState === 'active';
      setAppIsForeground(isActive);
      if (!isActive && isNavigatingActive) {
        setTrackingPausedReason('Foreground tracking paused while app is in background.');
      }
    });
    return () => sub.remove();
  }, [isNavigatingActive]);

  const hasActiveRoute = Boolean(routeData);

  useEffect(() => {
    if (!isNavigatingActive || !hasActiveRoute || guidanceState?.hasArrived || !appIsForeground) {
      return;
    }

    let cancelled = false;
    let watchHandle: { remove: () => void } | null = null;

    locationService
      .watchForegroundPosition(
        (telemetry) => {
          if (cancelled) return;
          const currentRoute = activeRouteRef.current;
          if (!currentRoute) return;

          setTrackingPausedReason(null);
          setGpsTelemetry({ success: true, telemetry });

          const base = guidanceRef.current ?? createInitialGuidanceState(currentRoute);
          const nextGuidance = stepGuidanceState(base, currentRoute, telemetry);
          guidanceRef.current = nextGuidance;
          setGuidanceState(nextGuidance);

          if (nextGuidance.shouldRequestReroute) {
            triggerAutoReroute(telemetry);
          }
        },
        (msg) => {
          if (!cancelled) {
            setTrackingPausedReason(msg);
          }
        },
      )
      .then((handle) => {
        if (cancelled) {
          handle.remove();
        } else {
          watchHandle = handle;
        }
      });

    return () => {
      cancelled = true;
      watchHandle?.remove();
    };
  }, [
    isNavigatingActive,
    hasActiveRoute,
    guidanceState?.hasArrived,
    appIsForeground,
    triggerAutoReroute,
  ]);

  const loadCampusMapData = useCallback(async () => {
    setMapDataState('LOADING');
    setMapErrorMessage(null);
    try {
      const { features, fromOfflineCache } =
        await navigationCacheService.loadCampusFeaturesCachedFirst();
      setLocations(features.buildings);
      setPaths(features.paths);
      setGates(features.gates ?? []);
      setCampusBoundary(features.campusBoundary ?? null);
      setOfflineNotice(
        fromOfflineCache
          ? 'Offline mode — showing cached campus data. Google Map tiles require network.'
          : null,
      );

      if (features.buildings.length === 0) {
        setMapDataState('EMPTY');
      } else {
        setMapDataState('READY');
      }
    } catch {
      setMapDataState('API_ERROR');
      setMapErrorMessage('Campus data unavailable. Check your network connection.');
    }
  }, []);

  const refreshGPS = useCallback(async () => {
    setGpsLoading(true);
    const result = await locationService.getCurrentTelemetry();
    setGpsTelemetry(result);
    setGpsLoading(false);

    if (result.success && result.telemetry) {
      const [lon, lat] = result.telemetry.coordinates;
      mapRef.current?.animateToRegion(
        {
          latitude: lat,
          longitude: lon,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        },
        350,
      );
    }
  }, []);

  useEffect(() => {
    loadCampusMapData();
    refreshGPS();
  }, [loadCampusMapData, refreshGPS]);

  useEffect(() => {
    if (initialDestinationId) {
      setSelectedLocationId(initialDestinationId);
    }
  }, [initialDestinationId]);

  useEffect(() => {
    if (!selectedLocationId) {
      setSelectedBuilding(null);
      return;
    }

    const fromFeatures = locations.find((b) => b.id === selectedLocationId);
    if (fromFeatures) {
      setSelectedBuilding(fromFeatures);
      setSelectedEntranceId(undefined);
      activeRouteRef.current = null;
      guidanceRef.current = null;
      setRouteData(null);
      setRouteError(null);
      setRerouteStatusMessage(null);
      setIsNavigatingActive(false);
      return;
    }

    let isMounted = true;
    getLocationDetails(selectedLocationId)
      .then((data) => {
        if (isMounted) {
          setSelectedBuilding(data.building);
          setSelectedEntranceId(undefined);
          activeRouteRef.current = null;
          guidanceRef.current = null;
          setRouteData(null);
          setRouteError(null);
          setRerouteStatusMessage(null);
          setIsNavigatingActive(false);
        }
      })
      .catch((err: unknown) => {
        if (isMounted) {
          setRouteError(err instanceof Error ? err.message : 'Failed to load location details');
        }
      });

    return () => {
      isMounted = false;
    };
  }, [selectedLocationId, locations]);

  const handleSelectBuilding = useCallback((locationId: string) => {
    setSelectedLocationId(locationId);
  }, []);

  const handleToggleLayer = useCallback((key: keyof LayerVisibility) => {
    setLayerVisibility((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const handleRecenter = useCallback(() => {
    if (gpsTelemetry?.success && gpsTelemetry.telemetry) {
      const [lon, lat] = gpsTelemetry.telemetry.coordinates;
      mapRef.current?.animateToRegion(
        {
          latitude: lat,
          longitude: lon,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        },
        350,
      );
    } else {
      mapRef.current?.animateToRegion(CHARUSAT_INITIAL_REGION, 350);
    }
  }, [gpsTelemetry]);

  const resolvedOrigin = useMemo(
    () =>
      resolveOriginParams({
        selectedOriginGate,
        selectedOriginBuilding,
        gpsTelemetry,
      }),
    [selectedOriginGate, selectedOriginBuilding, gpsTelemetry],
  );

  const handleCalculateRoute = useCallback(
    async (startActiveNav: boolean = false) => {
      if (!selectedLocationId || !selectedBuilding) {
        setRouteError('Please select a destination campus building.');
        return;
      }

      const navState = getDestinationNavigationState(selectedBuilding);
      if (!navState.canNavigate) {
        setRouteError(navState.guidanceMessage);
        return;
      }

      if (!resolvedOrigin) {
        setOriginPromptMessage('GPS unavailable — please select a starting gate or building.');
        setOriginModalVisible(true);
        return;
      }

      setRouteLoading(true);
      setRouteError(null);
      setRerouteStatusMessage(null);
      activeRouteRef.current = null;
      guidanceRef.current = null;
      setRouteData(null);

      const routeParams: CalculateRouteParams = {
        destinationLocationId: selectedLocationId,
        destinationEntranceId: selectedEntranceId,
        requireAccessible,
        allowUnverified: false,
        originType: resolvedOrigin.originType,
        originGateId: resolvedOrigin.originGateId,
        originCoordinates: resolvedOrigin.originCoordinates,
        originSource: resolvedOrigin.originSource,
        originEntityId: resolvedOrigin.originEntityId,
        originAccuracyMeters: resolvedOrigin.originAccuracyMeters,
      };

      const applyLoadedRoute = (res: RouteResponseData) => {
        activeRouteRef.current = res;
        setRouteData(res);
        setTrackingPausedReason(null);
        if (startActiveNav) {
          const initialGuidance = createInitialGuidanceState(res);
          guidanceRef.current = initialGuidance;
          setGuidanceState(initialGuidance);
          setIsNavigatingActive(true);
        } else {
          guidanceRef.current = null;
          setGuidanceState(null);
        }

        const coords = res.route.geometry?.coordinates?.map(([lon, lat]) => ({
          latitude: lat,
          longitude: lon,
        }));
        if (coords && coords.length > 1) {
          mapRef.current?.fitToCoordinates(coords, {
            edgePadding: { top: 80, right: 50, bottom: 260, left: 50 },
            animated: true,
          });
        }
      };

      try {
        const res = await calculatePedestrianRoute(routeParams, accessToken || undefined);
        // Only cache routes whose origin came from a user-picked gate or building (never GPS).
        if (!NavigationCacheService.isGpsOriginRoute(routeParams, res)) {
          await navigationCacheService.saveManualRoute(routeParams, res).catch(() => {});
        }
        setOfflineNotice(null);
        applyLoadedRoute(res);
      } catch (err: unknown) {
        if (!NavigationCacheService.isGpsOriginRoute(routeParams)) {
          const cachedRoute = await navigationCacheService
            .getCachedManualRoute(routeParams)
            .catch(() => null);
          if (cachedRoute) {
            setOfflineNotice(
              'Offline mode — showing cached route text & progress (Google Map tiles require network).',
            );
            applyLoadedRoute(cachedRoute);
            return;
          }
        }
        const message = err instanceof Error ? err.message : 'No verified route available';
        setRouteError(message);
        activeRouteRef.current = null;
        guidanceRef.current = null;
        setRouteData(null);
        setIsNavigatingActive(false);

        const lowerMsg = message.toLowerCase();
        if (
          lowerMsg.includes('outside supported') ||
          lowerMsg.includes('exceeding safety limit of 150m')
        ) {
          setOriginPromptMessage(
            'You appear outside campus bounds. Select GATE-01 (Main Entrance Gate) or a campus building to calculate a route.',
          );
          setOriginModalVisible(true);
        }
      } finally {
        setRouteLoading(false);
      }
    },
    [
      selectedLocationId,
      selectedBuilding,
      resolvedOrigin,
      selectedEntranceId,
      requireAccessible,
      accessToken,
    ],
  );

  const handleExitNavigation = useCallback(() => {
    setIsNavigatingActive(false);
    guidanceRef.current = null;
    activeRouteRef.current = null;
    setGuidanceState(null);
    setTrackingPausedReason(null);
    setRerouteStatusMessage(null);
    setRouteData(null);
    setRouteError(null);
    navigationCacheService.clearCachedRoutes().catch(() => {});
    onClearDestination?.();
  }, [onClearDestination]);

  useEffect(() => {
    if (exitNavigationSignal > 0) {
      handleExitNavigation();
    }
  }, [exitNavigationSignal, handleExitNavigation]);

  const gpsBadgeLabel = useMemo(() => {
    if (gpsLoading) return 'Acquiring GPS...';
    if (!gpsTelemetry?.success || !gpsTelemetry.telemetry) return 'GPS Unavailable (Pick Origin)';
    const { accuracyState } = gpsTelemetry.telemetry;
    if (accuracyState === GPSAccuracyState.GOOD) return 'GPS Ready';
    if (accuracyState === GPSAccuracyState.DEGRADED) return 'GPS Degraded';
    return 'Low GPS Accuracy';
  }, [gpsLoading, gpsTelemetry]);

  if (mapDataState === 'LOADING') {
    return (
      <View style={styles.centerState} testID="map-loading-state">
        <ActivityIndicator size="large" color="#1E3A8A" />
        <Text style={styles.stateTitle}>Loading CHARUSAT Campus Map...</Text>
      </View>
    );
  }

  if (mapDataState === 'API_ERROR' || mapDataState === 'EMPTY') {
    return (
      <View style={styles.centerState} testID="map-error-state">
        <Text style={styles.stateTitle}>
          {mapErrorMessage || 'No campus spatial features available.'}
        </Text>
        <TouchableOpacity style={styles.retryBtn} onPress={loadCampusMapData} testID="map-retry-btn">
          <Text style={styles.retryBtnText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        userInterfaceStyle="light"
        style={styles.map}
        initialRegion={CHARUSAT_INITIAL_REGION}
        showsUserLocation={true}
        showsMyLocationButton={false}
        showsCompass={true}
        testID="campus-map-view"
      >
        <StaticCampusLayers
          locations={locations}
          paths={paths}
          gates={gates}
          campusBoundary={campusBoundary}
          selectedLocationId={selectedLocationId}
          layerVisibility={layerVisibility}
          onSelectBuilding={handleSelectBuilding}
        />

        <ActiveRouteLayer routeData={routeData} requireAccessible={requireAccessible} />
      </MapView>

      {/* Top Overlay Controls */}
      <View style={[styles.topControls, { top: insets.top + 10 }]}>
        <TouchableOpacity
          style={styles.pillBtn}
          onPress={() => {
            if (!gpsTelemetry?.success) {
              setOriginPromptMessage(null);
              setOriginModalVisible(true);
            } else {
              refreshGPS();
            }
          }}
          testID="gps-status-pill"
        >
          <Text style={styles.pillText}>{gpsBadgeLabel}</Text>
        </TouchableOpacity>

        <View style={styles.rightControls}>
          <TouchableOpacity
            style={styles.pillBtn}
            onPress={() => setLegendVisible(true)}
            testID="legend-toggle-btn"
          >
            <Text style={styles.pillText}>Layers & Legend</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.pillBtn} onPress={handleRecenter} testID="recenter-btn">
            <Text style={styles.pillText}>Recenter</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Active Live Guidance Overlay or Destination Sheet */}
      {!isNavigatingActive && offlineNotice && (
        <View style={[styles.offlineBanner, { top: insets.top + 54 }]} testID="offline-map-banner">
          <Text style={styles.offlineBannerText}>{offlineNotice}</Text>
        </View>
      )}

      {isNavigatingActive && routeData && guidanceState ? (
        <LiveGuidanceOverlay
          building={selectedBuilding}
          routeData={routeData}
          guidance={guidanceState}
          trackingPausedReason={trackingPausedReason}
          rerouteStatusMessage={rerouteStatusMessage}
          offlineNotice={offlineNotice}
          onExitNavigation={handleExitNavigation}
        />
      ) : (
        <View style={styles.bottomContainer}>
          <DestinationSheet
            building={selectedBuilding}
            requireAccessible={requireAccessible}
            onToggleAccessible={setRequireAccessible}
            routeLoading={routeLoading}
            routeData={routeData}
            routeError={routeError}
            originLabel={resolvedOrigin?.label ?? 'Not selected (Tap to pick)'}
            onOpenOriginPicker={() => {
              setOriginPromptMessage(null);
              setOriginModalVisible(true);
            }}
            onCalculateRoute={handleCalculateRoute}
            onOpenLocationDetails={onOpenLocationDetails}
          />
        </View>
      )}

      <MapLegendModal
        visible={legendVisible}
        layerVisibility={layerVisibility}
        onToggleLayer={handleToggleLayer}
        onClose={() => setLegendVisible(false)}
      />

      <OriginPickerModal
        visible={originModalVisible}
        gpsAvailable={Boolean(gpsTelemetry?.success && gpsTelemetry.telemetry)}
        locations={locations}
        promptMessage={originPromptMessage}
        onSelectLiveGps={() => {
          setSelectedOriginGate(null);
          setSelectedOriginBuilding(null);
          setOriginModalVisible(false);
        }}
        onSelectGate={(gateId) => {
          setSelectedOriginGate(gateId);
          setSelectedOriginBuilding(null);
          setOriginModalVisible(false);
        }}
        onSelectBuilding={(b) => {
          setSelectedOriginGate(null);
          setSelectedOriginBuilding(b);
          setOriginModalVisible(false);
        }}
        onClose={() => setOriginModalVisible(false)}
      />
    </View>
  );
};

// Keep LocationVerificationStatus referenced for downstream test compatibility
export const _PHASE2_VERIFICATION_STATUS = LocationVerificationStatus;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  map: { flex: 1 },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#F8FAFC',
  },
  stateTitle: { fontSize: 15, fontWeight: '600', color: '#334155', marginTop: 12, textAlign: 'center' },
  retryBtn: {
    marginTop: 14,
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryBtnText: { color: '#FFFFFF', fontWeight: '700' },
  topControls: {
    position: 'absolute',
    top: 14,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rightControls: { flexDirection: 'row', gap: 8 },
  pillBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    elevation: 3,
  },
  pillText: { fontSize: 12, fontWeight: '700', color: '#0F172A' },
  bottomContainer: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  offlineBanner: {
    position: 'absolute',
    top: 56,
    left: 12,
    right: 12,
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  offlineBannerText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400E',
  },
  activeBanner: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 16,
    backgroundColor: '#1E3A8A',
    borderRadius: 16,
    padding: 16,
    elevation: 8,
  },
  activeTitle: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  activeSub: { fontSize: 12, color: '#FDE68A', marginTop: 4 },
  activeMeta: { fontSize: 14, fontWeight: '700', color: '#E2E8F0', marginTop: 6 },
  exitNavBtn: {
    marginTop: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  exitNavText: { color: '#1E3A8A', fontWeight: '700', fontSize: 14 },
});
