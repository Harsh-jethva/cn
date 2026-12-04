import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import {
  BuildingLocation,
  ExteriorEntrance,
  DirectoryFacility,
  FacilityCapabilityStatus,
  LocationVerificationStatus,
} from '@campusnav/shared';
import { getLocationDetails, searchCampusLocations } from '../services/navigation.api';
import { DirectoryApi } from '../services/directory.api';
import { savedPlacesService } from '../services/saved-places.service';
import { useAuth } from '../state/auth.context';
import { getItemNavigationStatus, isBuildingNavigable } from '../utils/navigation-eligibility';

interface LocationDetailScreenProps {
  locationId: string;
  facilityId?: string;
  onGoBack: () => void;
  onStartNavigation: (locationId: string, entranceId?: string) => void;
}

export const LocationDetailScreen: React.FC<LocationDetailScreenProps> = ({
  locationId,
  facilityId,
  onGoBack,
  onStartNavigation,
}) => {
  const { accessToken } = useAuth();

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [building, setBuilding] = useState<BuildingLocation | null>(null);
  const [entrances, setEntrances] = useState<ExteriorEntrance[]>([]);
  const [facility, setFacility] = useState<DirectoryFacility | null>(null);

  const [isSaved, setIsSaved] = useState<boolean>(false);

  const loadLocationData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (facilityId) {
        // Load directory facility
        const fac = await DirectoryApi.getFacilityById(facilityId, accessToken || undefined);
        setFacility(fac);
        if (fac.buildingId) {
          const bldgData = await getLocationDetails(fac.buildingId);
          setBuilding(bldgData.building);
          setEntrances(bldgData.entrances);
        }
      } else {
        // Load building location
        try {
          const bldgData = await getLocationDetails(locationId);
          setBuilding(bldgData.building);
          setEntrances(bldgData.entrances);
        } catch {
          // Fallback search if not direct building id
          const locs = await searchCampusLocations();
          const found = locs.find((l) => l.id === locationId);
          if (found) {
            setBuilding(found);
          } else {
            throw new Error('Location not found.');
          }
        }
      }

      // Check bookmark status
      const saved = await savedPlacesService.isPlaceSaved(facilityId || locationId);
      setIsSaved(saved);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to load location details.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [locationId, facilityId, accessToken]);

  useEffect(() => {
    loadLocationData();
  }, [loadLocationData]);

  const handleToggleBookmark = async () => {
    const targetId = facilityId || locationId;
    const type = facilityId ? 'FACILITY' : 'BUILDING';
    const updated = await savedPlacesService.toggleSavePlace(targetId, type);
    setIsSaved(updated);
  };

  const name = facility?.name || building?.name || 'Campus Location';
  const code = facility?.code || building?.code || '';
  const description = facility?.description || building?.description || '';
  const verificationStatus =
    facility?.verificationStatus ||
    building?.verificationStatus ||
    LocationVerificationStatus.UNVERIFIED;

  const isVerified = verificationStatus === LocationVerificationStatus.VERIFIED;
  const isDeprecated = verificationStatus === LocationVerificationStatus.DEPRECATED;

  const navStatus = getItemNavigationStatus({
    needsReview: Boolean(facility?.needsReview || building?.needsReview),
    hasBuildingLink: Boolean(facility ? facility.buildingId : building?.id),
    navigationAvailable: facility
      ? Boolean(facility.navigationAvailable || (building && isBuildingNavigable(building)))
      : isBuildingNavigable(building),
  });
  const canNavigate = navStatus.canNavigate;
  const isBlockedNoPath =
    building?.capabilityStatus === FacilityCapabilityStatus.BLOCKED_NO_TRACEABLE_PATH;
  const isOuterWaypoint =
    building?.capabilityStatus === FacilityCapabilityStatus.REACHABLE_OUTER_WAYPOINT;
  const isApproachOnly =
    building?.capabilityStatus === FacilityCapabilityStatus.REACHABLE_APPROACH;

  const renderStatusBadge = () => {
    if (navStatus.badgeLabel === 'Needs review') {
      return (
        <View style={[styles.statusBadge, styles.badgeUnverified]}>
          <Text style={styles.badgeUnverifiedText}>⚠ Needs review</Text>
        </View>
      );
    }
    if (navStatus.badgeLabel === 'No building linked') {
      return (
        <View style={[styles.statusBadge, styles.badgeUnverified]}>
          <Text style={styles.badgeUnverifiedText}>⚠ No building linked</Text>
        </View>
      );
    }
    if (isVerified) {
      return (
        <View style={[styles.statusBadge, styles.badgeVerified]}>
          <Text style={styles.badgeVerifiedText}>✓ Verified location</Text>
        </View>
      );
    }
    if (isDeprecated) {
      return (
        <View style={[styles.statusBadge, styles.badgeDeprecated]}>
          <Text style={styles.badgeDeprecatedText}>✕ Location unavailable</Text>
        </View>
      );
    }
    return (
      <View style={[styles.statusBadge, styles.badgeUnverified]}>
        <Text style={styles.badgeUnverifiedText}>⚠ Location not yet verified</Text>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#1E3A8A" />
        <Text style={styles.loadingText}>Loading campus location details...</Text>
      </View>
    );
  }

  if (error || (!building && !facility)) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorTitle}>Location Unavailable</Text>
        <Text style={styles.errorSubtitle}>
          {error || 'The requested campus location could not be loaded.'}
        </Text>
        <TouchableOpacity style={styles.backButton} onPress={onGoBack}>
          <Text style={styles.backButtonText}>← Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Top Header Bar */}
      <View style={styles.headerBar}>
        <TouchableOpacity
          style={styles.headerBtn}
          onPress={onGoBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Text style={styles.headerBtnText}>← Back</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.saveBtn, isSaved && styles.saveBtnActive]}
          onPress={handleToggleBookmark}
          accessibilityRole="button"
          accessibilityLabel={isSaved ? 'Remove from Saved Places' : 'Save this location'}
        >
          <Text style={[styles.saveBtnText, isSaved && styles.saveBtnTextActive]}>
            {isSaved ? '★ Saved' : '☆ Save Place'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Title & Status */}
        <View style={styles.titleSection}>
          <Text style={styles.mainTitle}>{name}</Text>
          {code ? <Text style={styles.codeSubtitle}>Code: {code}</Text> : null}
          <View style={styles.statusRow}>{renderStatusBadge()}</View>
        </View>

        {/* Primary Navigation Button */}
        <View style={styles.navActionCard}>
          {canNavigate ? (
            <TouchableOpacity
              style={styles.startNavBtn}
              onPress={() => {
                const targetBldgId = facility?.buildingId || building?.id;
                if (targetBldgId) {
                  onStartNavigation(targetBldgId);
                }
              }}
              accessibilityRole="button"
              accessibilityLabel={`Start navigation to ${name}`}
            >
              <Text style={styles.startNavBtnText}>🧭 Start Pedestrian Navigation</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.navDisabledContainer}>
              <Text style={styles.navDisabledTitle}>
                {navStatus.badgeLabel === 'Needs review'
                  ? 'Needs review'
                  : navStatus.badgeLabel === 'No building linked'
                    ? 'No building linked'
                    : isBlockedNoPath
                      ? 'No traceable path yet'
                      : 'Navigation Unavailable'}
              </Text>
              <Text style={styles.navDisabledReason}>
                {navStatus.badgeLabel === 'Needs review'
                  ? 'This venue is flagged for review and cannot be routed to yet.'
                  : navStatus.badgeLabel === 'No building linked'
                    ? 'No canonical campus building is linked to this facility yet.'
                    : isBlockedNoPath
                      ? 'No traceable path yet — pedestrian approach is not mapped for this building.'
                      : isDeprecated
                        ? 'This location is marked deprecated and is not accessible on the pedestrian graph.'
                        : 'This location is awaiting physical field cartography survey before pedestrian navigation can be generated.'}
              </Text>
            </View>
          )}
          {canNavigate && (isApproachOnly || isOuterWaypoint) ? (
            <Text style={[styles.navDisabledReason, { marginTop: 8, textAlign: 'left' }]}>
              {isOuterWaypoint
                ? 'Outer waypoint (Central Vista Promenade) — not a verified building entrance.'
                : 'Approach point, not a verified entrance. Physical doors are unverified.'}
            </Text>
          ) : null}
        </View>

        {/* Description / Overview */}
        {description ? (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionHeading}>About this Location</Text>
            <Text style={styles.sectionBody}>{description}</Text>
          </View>
        ) : null}

        {/* Textual Guidance / Floor location */}
        {facility?.textualGuidance || building?.textualGuidance ? (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionHeading}>Location & Floor Guidance</Text>
            <Text style={styles.guidanceBody}>
              📍 {facility?.textualGuidance || building?.textualGuidance}
            </Text>
          </View>
        ) : null}

        {/* Verified Entrances */}
        {entrances.length > 0 ? (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionHeading}>Verified Entrances ({entrances.length})</Text>
            {entrances.map((ent) => (
              <View key={ent.id} style={styles.entranceItem}>
                <View style={styles.entranceHeader}>
                  <Text style={styles.entranceName}>🚪 {ent.name}</Text>
                  {ent.isAccessibilityCompatible && (
                    <View style={styles.accessibleBadge}>
                      <Text style={styles.accessibleBadgeText}>♿ Accessible</Text>
                    </View>
                  )}
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {/* Departments */}
        {(facility?.departments && facility.departments.length > 0) ||
        (building?.departmentNames && building.departmentNames.length > 0) ? (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionHeading}>Departments & Academic Units</Text>
            {(facility?.departments || building?.departmentNames || []).map((dept, i) => (
              <Text key={i} style={styles.bulletItem}>
                • {dept}
              </Text>
            ))}
          </View>
        ) : null}

        {/* Amenities */}
        {facility?.amenities && facility.amenities.length > 0 ? (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionHeading}>Amenities & Facilities</Text>
            <View style={styles.chipsContainer}>
              {facility.amenities.map((amenity, i) => (
                <View key={i} style={styles.amenityChip}>
                  <Text style={styles.amenityChipText}>{amenity}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* Contact Info */}
        {facility?.contactInfo &&
        (facility.contactInfo.email ||
          facility.contactInfo.phone ||
          facility.contactInfo.officeHours ||
          facility.contactInfo.website) ? (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionHeading}>Contact & Office Hours</Text>
            {facility.contactInfo.officeHours ? (
              <Text style={styles.contactLine}>🕒 Hours: {facility.contactInfo.officeHours}</Text>
            ) : null}
            {facility.contactInfo.email ? (
              <Text style={styles.contactLine}>✉ Email: {facility.contactInfo.email}</Text>
            ) : null}
            {facility.contactInfo.phone ? (
              <Text style={styles.contactLine}>📞 Phone: {facility.contactInfo.phone}</Text>
            ) : null}
            {facility.contactInfo.website ? (
              <Text style={styles.contactLine}>🌐 Website: {facility.contactInfo.website}</Text>
            ) : null}
          </View>
        ) : null}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F8FAFC',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  errorSubtitle: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 20,
  },
  backButton: {
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  headerBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  saveBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  saveBtnActive: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  saveBtnTextActive: {
    color: '#B45309',
  },
  scrollContent: {
    flex: 1,
    padding: 16,
  },
  titleSection: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  mainTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 26,
  },
  codeSubtitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 4,
  },
  statusRow: {
    marginTop: 10,
    flexDirection: 'row',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeVerified: {
    backgroundColor: '#DCFCE7',
  },
  badgeVerifiedText: {
    color: '#15803D',
    fontWeight: '700',
    fontSize: 12,
  },
  badgeUnverified: {
    backgroundColor: '#FEF3C7',
  },
  badgeUnverifiedText: {
    color: '#B45309',
    fontWeight: '700',
    fontSize: 12,
  },
  badgeDeprecated: {
    backgroundColor: '#FEE2E2',
  },
  badgeDeprecatedText: {
    color: '#B91C1C',
    fontWeight: '700',
    fontSize: 12,
  },
  navActionCard: {
    marginBottom: 16,
  },
  startNavBtn: {
    backgroundColor: '#1E3A8A',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  startNavBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
  navDisabledContainer: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    borderRadius: 10,
  },
  navDisabledTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 4,
  },
  navDisabledReason: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  sectionBody: {
    fontSize: 14,
    color: '#334155',
    lineHeight: 21,
  },
  guidanceBody: {
    fontSize: 14,
    color: '#1E3A8A',
    fontWeight: '600',
    lineHeight: 20,
  },
  entranceItem: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  entranceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  entranceName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
  },
  accessibleBadge: {
    backgroundColor: '#E0E7FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  accessibleBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3730A3',
  },
  bulletItem: {
    fontSize: 14,
    color: '#334155',
    lineHeight: 22,
    marginLeft: 4,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  amenityChip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  amenityChipText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  contactLine: {
    fontSize: 13,
    color: '#334155',
    marginBottom: 4,
  },
});
