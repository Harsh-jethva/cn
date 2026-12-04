import React from 'react';
import { Marker, Polyline } from 'react-native-maps';
import { RouteResponseData } from '../../services/navigation.api';

export interface ActiveRouteLayerProps {
  routeData: RouteResponseData | null;
  requireAccessible: boolean;
}

export const ActiveRouteLayer: React.FC<ActiveRouteLayerProps> = ({
  routeData,
  requireAccessible,
}) => {
  if (!routeData) return null;

  const polylinePoints =
    routeData.route.geometry?.coordinates?.map(([lon, lat]) => ({
      latitude: lat,
      longitude: lon,
    })) ?? [];

  const destCoords = routeData.destinationEntrance?.coordinates;
  const originCoord = polylinePoints[0];

  return (
    <>
      {originCoord && (
        <Marker
          coordinate={originCoord}
          title="Route Start"
          pinColor="green"
          tracksViewChanges={false}
          zIndex={9}
          testID="route-origin-marker"
        />
      )}

      {destCoords && destCoords.length >= 2 && (
        <Marker
          coordinate={{ latitude: destCoords[1], longitude: destCoords[0] }}
          title={
            routeData.isOuterWaypoint
              ? 'Outer Waypoint: Central Vista Promenade'
              : routeData.isApproachOnly
                ? 'Approach Point (Not a Verified Entrance)'
                : `Target Entrance: ${routeData.destinationEntrance.name}`
          }
          description={
            routeData.isOuterWaypoint
              ? 'Outer waypoint — not a building entrance'
              : routeData.isApproachOnly
                ? 'Approach point, not a verified entrance'
                : routeData.destinationEntrance.isAccessibilityCompatible
                  ? 'Verified Entrance'
                  : 'Standard Entrance'
          }
          pinColor={routeData.isOuterWaypoint || routeData.isApproachOnly ? 'orange' : 'gold'}
          tracksViewChanges={false}
          zIndex={11}
          testID="target-destination-marker"
        />
      )}

      {polylinePoints.length > 1 && (
        <Polyline
          coordinates={polylinePoints}
          strokeColor={requireAccessible ? '#059669' : '#1E3A8A'}
          strokeWidth={5}
          zIndex={10}
          testID="active-route-polyline"
        />
      )}
    </>
  );
};
