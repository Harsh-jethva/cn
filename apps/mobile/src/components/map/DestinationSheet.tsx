import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { BuildingLocation, FacilityCapabilityStatus } from '@campusnav/shared';
import { RouteResponseData } from '../../services/navigation.api';

export interface DestinationNavigationState {
  canNavigate: boolean;
  statusBadge: string;
  guidanceMessage: string;
}

export function getDestinationNavigationState(
  building: BuildingLocation | null,
  options?: { noBuildingLinked?: boolean },
): DestinationNavigationState {
  if (options?.noBuildingLinked) {
    return {
      canNavigate: false,
      statusBadge: 'No building linked',
      guidanceMessage: 'No building linked — this facility cannot be navigated to yet.',
    };
  }
  if (!building) {
    return {
      canNavigate: false,
      statusBadge: 'No building selected',
      guidanceMessage: 'Select a campus building on the map.',
    };
  }
  if (building.needsReview) {
    return {
      canNavigate: false,
      statusBadge: 'Needs review',
      guidanceMessage:
        building.reviewReason || 'Needs review — venue mapping is pending owner confirmation.',
    };
  }
  if (building.capabilityStatus === FacilityCapabilityStatus.BLOCKED_NO_TRACEABLE_PATH) {
    return {
      canNavigate: false,
      statusBadge: 'No traceable path yet',
      guidanceMessage: 'No traceable path yet — pedestrian approach is not mapped for this building.',
    };
  }
  if (building.capabilityStatus === FacilityCapabilityStatus.REACHABLE_OUTER_WAYPOINT) {
    return {
      canNavigate: true,
      statusBadge: 'Outer waypoint',
      guidanceMessage: 'Outer waypoint (Central Vista Promenade) — not a verified building entrance.',
    };
  }
  return {
    canNavigate: true,
    statusBadge: 'Approach point, not a verified entrance',
    guidanceMessage: 'Approach point, not a verified entrance. Physical doors are unverified.',
  };
}

export interface DestinationSheetProps {
  building: BuildingLocation | null;
  noBuildingLinked?: boolean;
  requireAccessible: boolean;
  onToggleAccessible: (value: boolean) => void;
  routeLoading: boolean;
  routeData: RouteResponseData | null;
  routeError: string | null;
  originLabel: string;
  onOpenOriginPicker: () => void;
  onCalculateRoute: (startActiveNav: boolean) => void;
  onOpenLocationDetails?: (locationId: string) => void;
}

export const DestinationSheet: React.FC<DestinationSheetProps> = ({
  building,
  noBuildingLinked,
  requireAccessible,
  onToggleAccessible,
  routeLoading,
  routeData,
  routeError,
  originLabel,
  onOpenOriginPicker,
  onCalculateRoute,
  onOpenLocationDetails,
}) => {
  const navState = getDestinationNavigationState(building, { noBuildingLinked });

  if (!building && !noBuildingLinked) {
    return (
      <View style={styles.sheet} testID="destination-sheet-empty">
        <Text style={styles.title}>Select a Campus Building</Text>
        <Text style={styles.subtitle}>Tap any building footprint or marker on the CHARUSAT map.</Text>
      </View>
    );
  }

  return (
    <View style={styles.sheet} testID="destination-sheet">
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>
            {building?.name || 'Unlinked Facility'}
          </Text>
          <Text style={styles.codeText}>{building?.code || 'NO BUILDING'}</Text>
        </View>
        {building && onOpenLocationDetails && (
          <TouchableOpacity
            style={styles.detailsBtn}
            onPress={() => onOpenLocationDetails(building.id)}
            testID="destination-details-btn"
          >
            <Text style={styles.detailsBtnText}>Details</Text>
          </TouchableOpacity>
        )}
      </View>

      <View
        style={[
          styles.statusBanner,
          navState.canNavigate ? styles.statusBannerWarn : styles.statusBannerBlocked,
        ]}
        testID="destination-status-banner"
      >
        <Text style={styles.statusBadge}>{navState.statusBadge}</Text>
        <Text style={styles.statusText}>{navState.guidanceMessage}</Text>
      </View>

      <TouchableOpacity style={styles.originRow} onPress={onOpenOriginPicker} testID="origin-picker-trigger">
        <Text style={styles.originLabel}>Start:</Text>
        <Text style={styles.originValue} numberOfLines={1}>
          {originLabel}
        </Text>
        <Text style={styles.originChange}>Change</Text>
      </TouchableOpacity>

      <View style={styles.accessRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.accessTitle}>Wheelchair Accessible Route</Text>
          <Text style={styles.accessSubtitle}>Step-free data unverified</Text>
        </View>
        <Switch
          value={requireAccessible}
          onValueChange={onToggleAccessible}
          testID="accessibility-switch"
        />
      </View>

      {routeError && (
        <View style={styles.errorBox} testID="route-error-box">
          <Text style={styles.errorText}>{routeError}</Text>
        </View>
      )}

      {routeData && (
        <View style={styles.routeSummary} testID="route-summary-box">
          <Text style={styles.routeStats}>
            {Math.round(routeData.route.totalDistanceMeters)} m
            {typeof routeData.route.estimatedDurationSeconds === 'number'
              ? ` · ~${Math.max(1, Math.round(routeData.route.estimatedDurationSeconds / 60))} min walk`
              : ''}
          </Text>
          <Text style={styles.routeArrival}>{routeData.arrivalPointLabel}</Text>
        </View>
      )}

      {navState.canNavigate && (
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.primaryBtn, styles.previewBtn]}
            onPress={() => onCalculateRoute(false)}
            disabled={routeLoading}
            testID="preview-route-btn"
          >
            {routeLoading ? (
              <ActivityIndicator size="small" color="#1E3A8A" />
            ) : (
              <Text style={styles.previewBtnText}>Preview Route</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => onCalculateRoute(true)}
            disabled={routeLoading}
            testID="navigate-btn"
          >
            <Text style={styles.primaryBtnText}>Navigate</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 18,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 10,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  title: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  subtitle: { fontSize: 13, color: '#64748B', marginTop: 4 },
  codeText: { fontSize: 12, fontWeight: '600', color: '#475569', marginTop: 2 },
  detailsBtn: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 8,
  },
  detailsBtnText: { color: '#1E3A8A', fontSize: 12, fontWeight: '700' },
  statusBanner: {
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
  },
  statusBannerWarn: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  statusBannerBlocked: {
    backgroundColor: '#F1F5F9',
    borderColor: '#CBD5E1',
  },
  statusBadge: { fontSize: 12, fontWeight: '700', color: '#0F172A', marginBottom: 2 },
  statusText: { fontSize: 12, color: '#334155' },
  originRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 8,
  },
  originLabel: { fontSize: 12, fontWeight: '700', color: '#475569', marginRight: 6 },
  originValue: { flex: 1, fontSize: 13, color: '#0F172A' },
  originChange: { fontSize: 12, fontWeight: '700', color: '#2563EB', marginLeft: 8 },
  accessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  accessTitle: { fontSize: 13, fontWeight: '600', color: '#0F172A' },
  accessSubtitle: { fontSize: 11, color: '#B45309', fontWeight: '600' },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
  errorText: { fontSize: 12, color: '#991B1B' },
  routeSummary: {
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    padding: 8,
    marginBottom: 10,
  },
  routeStats: { fontSize: 14, fontWeight: '700', color: '#1E3A8A' },
  routeArrival: { fontSize: 12, color: '#334155', marginTop: 2 },
  actionsRow: { flexDirection: 'row', gap: 10 },
  primaryBtn: {
    flex: 1,
    backgroundColor: '#1E3A8A',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewBtn: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  previewBtnText: { color: '#1E3A8A', fontSize: 14, fontWeight: '700' },
});
