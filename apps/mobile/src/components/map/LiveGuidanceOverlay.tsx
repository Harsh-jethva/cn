import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { BuildingLocation, NavigationState } from '@campusnav/shared';
import { LiveGuidanceState } from '../../navigation/live-guidance-engine';
import { RouteResponseData } from '../../services/navigation.api';

export interface LiveGuidanceOverlayProps {
  building: BuildingLocation | null;
  routeData: RouteResponseData;
  guidance: LiveGuidanceState;
  trackingPausedReason: string | null;
  rerouteStatusMessage?: string | null;
  offlineNotice?: string | null;
  onExitNavigation: () => void;
}

export const LiveGuidanceOverlay: React.FC<LiveGuidanceOverlayProps> = ({
  building,
  routeData,
  guidance,
  trackingPausedReason,
  rerouteStatusMessage,
  offlineNotice,
  onExitNavigation,
}) => {
  const approachDisclaimer = routeData.isOuterWaypoint
    ? 'Outer waypoint (Central Vista Promenade) — not a verified door entrance'
    : routeData.isApproachOnly
      ? 'Approach point, not a verified entrance'
      : routeData.arrivalPointLabel;

  return (
    <View
      style={[styles.card, guidance.hasArrived && styles.cardArrived]}
      testID="active-navigation-overlay"
    >
      <Text style={styles.destTitle} numberOfLines={1}>
        {building?.name || routeData.building.name}
      </Text>

      <Text style={styles.instruction} testID="live-guidance-instruction">
        {guidance.hasArrived ? 'Arrived at destination' : guidance.currentInstruction}
      </Text>

      {!guidance.hasArrived && guidance.nextInstruction && (
        <Text style={styles.nextStep}>
          In {guidance.distanceToNextManeuverMeters} m → {guidance.nextInstruction}
        </Text>
      )}

      {guidance.gpsQualityWarning && (
        <View style={styles.warnBox} testID="live-gps-warning">
          <Text style={styles.warnText}>{guidance.gpsQualityWarning}</Text>
        </View>
      )}

      {trackingPausedReason && (
        <View style={styles.warnBox} testID="tracking-paused-banner">
          <Text style={styles.warnText}>{trackingPausedReason}</Text>
        </View>
      )}

      {!guidance.hasArrived && rerouteStatusMessage && (
        <View style={styles.warnBox} testID="reroute-status-banner">
          <Text style={styles.warnText}>{rerouteStatusMessage}</Text>
        </View>
      )}

      {!guidance.hasArrived &&
        !rerouteStatusMessage &&
        guidance.navState === NavigationState.OFF_ROUTE_WAITING && (
          <View style={styles.warnBox} testID="off-route-waiting-banner">
            <Text style={styles.warnText}>
              Off route ({guidance.crossTrackDistanceMeters} m away) — confirming deviation...
            </Text>
          </View>
        )}

      {offlineNotice && (
        <View style={styles.warnBox} testID="offline-guidance-banner">
          <Text style={styles.warnText}>{offlineNotice}</Text>
        </View>
      )}

      {guidance.hasArrived ? (
        <View style={styles.arrivalBox} testID="arrival-guidance-box">
          <Text style={styles.arrivalLabel}>{approachDisclaimer}</Text>
          {building?.textualGuidance ? (
            <Text style={styles.textualGuidance}>{building.textualGuidance}</Text>
          ) : (
            <Text style={styles.textualGuidance}>
              Follow campus signage from this outdoor approach point.
            </Text>
          )}
        </View>
      ) : (
        <View style={styles.metaRow}>
          <Text style={styles.metaText} testID="live-remaining-distance">
            {guidance.remainingDistanceMeters} m remaining
            {typeof guidance.estimatedRemainingSeconds === 'number'
              ? ` · ~${Math.max(1, Math.round(guidance.estimatedRemainingSeconds / 60))} min`
              : ''}
          </Text>
          <Text style={styles.disclaimerText}>{approachDisclaimer}</Text>
        </View>
      )}

      <TouchableOpacity
        style={styles.exitBtn}
        onPress={onExitNavigation}
        testID="exit-navigation-btn"
      >
        <Text style={styles.exitBtnText}>
          {guidance.hasArrived ? 'Finish Navigation' : 'Exit Navigation'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 16,
    backgroundColor: '#1E3A8A',
    borderRadius: 16,
    padding: 16,
    elevation: 8,
  },
  cardArrived: {
    backgroundColor: '#065F46',
  },
  destTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#BFDBFE',
  },
  instruction: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 4,
  },
  nextStep: {
    fontSize: 13,
    color: '#E2E8F0',
    marginTop: 4,
  },
  warnBox: {
    marginTop: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.22)',
    borderRadius: 8,
    padding: 8,
  },
  warnText: {
    fontSize: 12,
    color: '#FDE68A',
    fontWeight: '600',
  },
  arrivalBox: {
    marginTop: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 10,
    padding: 10,
  },
  arrivalLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FDE68A',
  },
  textualGuidance: {
    fontSize: 13,
    color: '#FFFFFF',
    marginTop: 4,
  },
  metaRow: {
    marginTop: 8,
  },
  metaText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  disclaimerText: {
    fontSize: 11,
    color: '#FDE68A',
    marginTop: 2,
  },
  exitBtn: {
    marginTop: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  exitBtnText: {
    color: '#0F172A',
    fontWeight: '700',
    fontSize: 14,
  },
});
