import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Marker, Polygon, Polyline } from 'react-native-maps';
import {
  BuildingLocation,
  CampusBoundaryFeature,
  CampusGateFeature,
  FacilityCapabilityStatus,
  LocationVerificationStatus,
  PedestrianEdge,
} from '@campusnav/shared';

export interface LayerVisibility {
  boundary: boolean;
  footprints: boolean;
  paths: boolean;
  gates: boolean;
}

export interface StaticCampusLayersProps {
  locations: BuildingLocation[];
  paths: PedestrianEdge[];
  gates: CampusGateFeature[];
  campusBoundary: CampusBoundaryFeature | null;
  selectedLocationId: string | null;
  layerVisibility: LayerVisibility;
  onSelectBuilding: (locationId: string) => void;
  onSelectGate?: (gate: CampusGateFeature) => void;
}

export function getBuildingStatusCue(loc: BuildingLocation): {
  symbol: string;
  label: string;
  strokeColor: string;
  fillColor: string;
  dashPattern?: number[];
} {
  if (loc.needsReview) {
    return {
      symbol: '⚠',
      label: 'Needs Review',
      strokeColor: '#B45309',
      fillColor: 'rgba(245, 158, 11, 0.14)',
      dashPattern: [3, 3],
    };
  }
  if (loc.capabilityStatus === FacilityCapabilityStatus.BLOCKED_NO_TRACEABLE_PATH) {
    return {
      symbol: '⊘',
      label: 'Blocked',
      strokeColor: '#64748B',
      fillColor: 'rgba(100, 116, 139, 0.12)',
      dashPattern: [2, 4],
    };
  }
  if (loc.capabilityStatus === FacilityCapabilityStatus.REACHABLE_OUTER_WAYPOINT) {
    return {
      symbol: '◎',
      label: 'Outer Waypoint',
      strokeColor: '#D97706',
      fillColor: 'rgba(217, 119, 6, 0.16)',
      dashPattern: [6, 4],
    };
  }
  if (loc.verificationStatus === LocationVerificationStatus.VERIFIED) {
    return {
      symbol: '↗',
      label: 'Approach Only',
      strokeColor: '#1E3A8A',
      fillColor: 'rgba(30, 58, 138, 0.16)',
      dashPattern: [4, 4],
    };
  }
  return {
    symbol: '↗',
    label: 'Approach Only',
    strokeColor: '#2563EB',
    fillColor: 'rgba(37, 99, 235, 0.12)',
    dashPattern: [4, 4],
  };
}

export const StaticCampusLayersInner: React.FC<StaticCampusLayersProps> = ({
  locations,
  paths,
  gates,
  campusBoundary,
  selectedLocationId,
  layerVisibility,
  onSelectBuilding,
  onSelectGate,
}) => {
  return (
    <>
      {/* Layer 0: Official Campus Boundary */}
      {layerVisibility.boundary &&
        campusBoundary?.geometry?.coordinates?.[0] &&
        campusBoundary.geometry.coordinates[0].length >= 3 && (
          <Polygon
            key={`boundary-${campusBoundary.id}`}
            coordinates={campusBoundary.geometry.coordinates[0].map(([lon, lat]) => ({
              latitude: lat,
              longitude: lon,
            }))}
            fillColor="rgba(30, 58, 138, 0.03)"
            strokeColor="#0F172A"
            strokeWidth={2}
            lineDashPattern={[8, 4]}
            zIndex={0}
            testID="campus-boundary-polygon"
          />
        )}

      {/* Layer 1: Clutter-safe Thin Pedestrian Paths (108 edges) */}
      {layerVisibility.paths &&
        paths.map((p) => {
          if (!p.geometry || p.geometry.length < 2) return null;
          const isVerified = p.verificationStatus === LocationVerificationStatus.VERIFIED;
          return (
            <Polyline
              key={`path-${p.id}`}
              coordinates={p.geometry.map(([lon, lat]) => ({ latitude: lat, longitude: lon }))}
              strokeColor={isVerified ? 'rgba(37, 99, 235, 0.78)' : 'rgba(100, 116, 139, 0.55)'}
              strokeWidth={isVerified ? 2 : 1.5}
              lineDashPattern={isVerified ? undefined : [6, 4]}
              zIndex={1}
              testID={`path-polyline-${p.id}`}
            />
          );
        })}

      {/* Layer 2: Tappable Building Footprints + Always-Visible Non-Colour Status Badges */}
      {layerVisibility.footprints &&
        locations.map((loc) => {
          const cue = getBuildingStatusCue(loc);
          const isSelected = loc.id === selectedLocationId;
          const ring = loc.footprintGeometry?.coordinates?.[0];
          const hasPolygon = Boolean(ring && ring.length >= 3);

          return (
            <React.Fragment key={`bldg-group-${loc.id}`}>
              {hasPolygon && ring && (
                <Polygon
                  coordinates={ring.map(([lon, lat]) => ({ latitude: lat, longitude: lon }))}
                  fillColor={isSelected ? 'rgba(30, 58, 138, 0.28)' : cue.fillColor}
                  strokeColor={isSelected ? '#172554' : cue.strokeColor}
                  strokeWidth={isSelected ? 2.5 : 1.5}
                  lineDashPattern={cue.dashPattern}
                  tappable={true}
                  onPress={() => onSelectBuilding(loc.id)}
                  zIndex={2}
                  testID={`footprint-polygon-${loc.id}`}
                />
              )}

              {loc.coordinates && loc.coordinates.length >= 2 && (
                <Marker
                  coordinate={{ latitude: loc.coordinates[1], longitude: loc.coordinates[0] }}
                  onPress={() => onSelectBuilding(loc.id)}
                  tracksViewChanges={false}
                  zIndex={3}
                  testID={`dest-marker-${loc.id}`}
                >
                  <View
                    style={[
                      styles.buildingBadge,
                      { borderColor: cue.strokeColor },
                      isSelected && styles.buildingBadgeSelected,
                    ]}
                  >
                    <Text style={[styles.badgeSymbol, { color: isSelected ? '#FFFFFF' : cue.strokeColor }]}>
                      {cue.symbol}
                    </Text>
                    <Text style={[styles.badgeCode, isSelected && styles.badgeCodeSelected]}>
                      {loc.code}
                    </Text>
                  </View>
                </Marker>
              )}
            </React.Fragment>
          );
        })}

      {/* Layer 3: Campus Gates */}
      {layerVisibility.gates &&
        gates.map((gate) => {
          if (!gate.coordinates || gate.coordinates.length < 2) return null;
          return (
            <Marker
              key={`gate-${gate.id}`}
              coordinate={{ latitude: gate.coordinates[1], longitude: gate.coordinates[0] }}
              title={gate.name}
              description={gate.isPublicIngress ? 'Public Pedestrian Gate' : 'Restricted Service/Utility Gate'}
              pinColor={gate.isPublicIngress ? 'green' : 'red'}
              onPress={() => onSelectGate?.(gate)}
              tracksViewChanges={false}
              zIndex={4}
              testID={`gate-marker-${gate.id}`}
            />
          );
        })}
    </>
  );
};

export const StaticCampusLayers = React.memo(StaticCampusLayersInner);

const styles = StyleSheet.create({
  buildingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  buildingBadgeSelected: {
    backgroundColor: '#1E3A8A',
    borderColor: '#172554',
  },
  badgeSymbol: {
    fontSize: 11,
    fontWeight: '800',
    marginRight: 3,
  },
  badgeCode: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0F172A',
  },
  badgeCodeSelected: {
    color: '#FFFFFF',
  },
});
