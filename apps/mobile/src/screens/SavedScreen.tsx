import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { BuildingLocation, DirectoryFacility, LocationVerificationStatus } from '@campusnav/shared';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { savedPlacesService } from '../services/saved-places.service';
import { searchCampusLocations } from '../services/navigation.api';
import { DirectoryApi } from '../services/directory.api';
import { useAuth } from '../state/auth.context';

interface SavedItem {
  id: string;
  name: string;
  code?: string;
  type: 'BUILDING' | 'FACILITY';
  verificationStatus: LocationVerificationStatus;
  buildingId?: string;
  navigationAvailable: boolean;
}

interface SavedScreenProps {
  onOpenLocation: (locationId: string, facilityId?: string) => void;
  onNavigateToLocation: (locationId: string) => void;
  onExploreCampus: () => void;
}

export const SavedScreen: React.FC<SavedScreenProps> = ({
  onOpenLocation,
  onNavigateToLocation,
  onExploreCampus,
}) => {
  const { accessToken } = useAuth();
  const insets = useSafeAreaInsets();
  const [savedItems, setSavedItems] = useState<SavedItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const loadSavedPlaces = useCallback(async () => {
    try {
      setLoading(true);
      const records = await savedPlacesService.getAllSavedPlaces();

      if (records.length === 0) {
        setSavedItems([]);
        return;
      }

      // Fetch authoritative listings to enrich saved IDs
      const [buildings, facilitiesRes] = await Promise.all([
        searchCampusLocations().catch(() => [] as BuildingLocation[]),
        DirectoryApi.searchDirectory({ limit: 100 }, accessToken || undefined).catch(() => ({
          items: [] as DirectoryFacility[],
          total: 0,
        })),
      ]);

      const items: SavedItem[] = [];

      for (const rec of records) {
        if (rec.locationType === 'FACILITY') {
          const fac = facilitiesRes.items.find((f) => f.id === rec.locationId);
          if (fac) {
            items.push({
              id: fac.id,
              name: fac.name,
              code: fac.code,
              type: 'FACILITY',
              verificationStatus: fac.verificationStatus,
              buildingId: fac.buildingId,
              navigationAvailable: fac.navigationAvailable,
            });
            continue;
          }
        }

        // Fallback or Building lookup
        const bldg = buildings.find((b) => b.id === rec.locationId);
        if (bldg) {
          const isVerified = bldg.verificationStatus === LocationVerificationStatus.VERIFIED;
          items.push({
            id: bldg.id,
            name: bldg.name,
            code: bldg.code,
            type: 'BUILDING',
            verificationStatus: bldg.verificationStatus,
            buildingId: bldg.id,
            navigationAvailable: isVerified && (bldg.exteriorEntranceIds?.length ?? 0) > 0,
          });
        }
      }

      setSavedItems(items);
    } catch {
      setSavedItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadSavedPlaces();
  }, [loadSavedPlaces]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadSavedPlaces();
  }, [loadSavedPlaces]);

  const handleRemove = async (id: string) => {
    await savedPlacesService.removeSavedPlace(id);
    setSavedItems((prev) => prev.filter((item) => item.id !== id));
  };

  const renderSavedItem = ({ item }: { item: SavedItem }) => {
    const isVerified = item.verificationStatus === LocationVerificationStatus.VERIFIED;

    return (
      <View style={styles.card} testID={`saved-item-${item.id}`}>
        <View style={styles.cardHeader}>
          <View style={styles.headerTitleArea}>
            <Text style={styles.itemTypeBadge}>{item.type}</Text>
            <Text style={styles.itemName}>{item.name}</Text>
            {item.code ? <Text style={styles.itemCode}>Code: {item.code}</Text> : null}
          </View>
          <TouchableOpacity
            style={styles.unsaveBtn}
            onPress={() => handleRemove(item.id)}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${item.name} from saved places`}
          >
            <Text style={styles.unsaveBtnText}>★ Saved</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statusRow}>
          <View style={[styles.badge, isVerified ? styles.badgeVerified : styles.badgeUnverified]}>
            <Text
              style={[
                styles.badgeText,
                isVerified ? styles.badgeVerifiedText : styles.badgeUnverifiedText,
              ]}
            >
              {isVerified ? '✓ Verified location' : '⚠ Not yet verified'}
            </Text>
          </View>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.detailsBtn}
            onPress={() => {
              if (item.type === 'FACILITY') {
                onOpenLocation(item.buildingId || item.id, item.id);
              } else {
                onOpenLocation(item.id);
              }
            }}
            accessibilityRole="button"
            accessibilityLabel={`View details for ${item.name}`}
          >
            <Text style={styles.detailsBtnText}>View Details</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navBtn, !item.navigationAvailable && styles.navBtnDisabled]}
            disabled={!item.navigationAvailable}
            onPress={() => {
              if (item.buildingId) {
                onNavigateToLocation(item.buildingId);
              }
            }}
            accessibilityRole="button"
            accessibilityLabel={`Navigate to ${item.name}`}
          >
            <Text
              style={[styles.navBtnText, !item.navigationAvailable && styles.navBtnTextDisabled]}
            >
              {item.navigationAvailable ? '🧭 Navigate' : 'Nav Unavailable'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#1E3A8A" />
        <Text style={styles.loadingText}>Loading saved places...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={[styles.topHeader, { paddingTop: insets.top + 12 }]}>
        <Text style={styles.screenTitle}>Saved Places</Text>
        <Text style={styles.screenSubtitle}>
          Quick access to your bookmarked CHARUSAT buildings and facilities.
        </Text>
      </View>

      {savedItems.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>★</Text>
          <Text style={styles.emptyTitle}>No Saved Places Yet</Text>
          <Text style={styles.emptySubtitle}>
            Save your frequently visited campus buildings, labs, departments, or libraries to access
            them quickly.
          </Text>
          <TouchableOpacity style={styles.exploreBtn} onPress={onExploreCampus}>
            <Text style={styles.exploreBtnText}>🔍 Explore Campus Directory</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={savedItems}
          keyExtractor={(item) => item.id}
          renderItem={renderSavedItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#1E3A8A']} />
          }
        />
      )}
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
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#64748B',
  },
  topHeader: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  screenTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  screenSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerTitleArea: {
    flex: 1,
    marginRight: 10,
  },
  itemTypeBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284C7',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 22,
  },
  itemCode: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 2,
  },
  unsaveBtn: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  unsaveBtnText: {
    color: '#B45309',
    fontSize: 12,
    fontWeight: '700',
  },
  statusRow: {
    marginTop: 8,
    flexDirection: 'row',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgeVerified: {
    backgroundColor: '#DCFCE7',
  },
  badgeVerifiedText: {
    color: '#15803D',
    fontWeight: '700',
    fontSize: 11,
  },
  badgeUnverified: {
    backgroundColor: '#FEF3C7',
  },
  badgeUnverifiedText: {
    color: '#B45309',
    fontWeight: '700',
    fontSize: 11,
  },
  actionRow: {
    flexDirection: 'row',
    marginTop: 14,
    gap: 10,
  },
  detailsBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  detailsBtnText: {
    color: '#334155',
    fontWeight: '700',
    fontSize: 13,
  },
  navBtn: {
    flex: 1,
    backgroundColor: '#1E3A8A',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  navBtnDisabled: {
    backgroundColor: '#E2E8F0',
  },
  navBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  navBtnTextDisabled: {
    color: '#94A3B8',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyIcon: {
    fontSize: 48,
    color: '#CBD5E1',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  exploreBtn: {
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 8,
  },
  exploreBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
