import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
} from 'react-native';
import {
  BuildingLocation,
  DirectoryFacility,
  FacilityCategory,
  LocationVerificationStatus,
} from '@campusnav/shared';
import { searchCampusLocations } from '../services/navigation.api';
import { DirectoryApi } from '../services/directory.api';
import { useAuth } from '../state/auth.context';
import { getItemNavigationStatus, isBuildingNavigable } from '../utils/navigation-eligibility';

interface SearchResultItem {
  id: string;
  name: string;
  code?: string;
  categoryLabel: string;
  type: 'BUILDING' | 'FACILITY';
  description?: string;
  departments?: string[];
  verificationStatus: LocationVerificationStatus;
  buildingId?: string;
  navigationAvailable: boolean;
  needsReview?: boolean;
  rawFacilityId?: string;
}

interface SearchScreenProps {
  onSelectDestination?: (locationId: string) => void;
  onOpenLocation?: (locationId: string, facilityId?: string) => void;
}

const CATEGORY_FILTERS: { label: string; value: FacilityCategory | 'ALL' }[] = [
  { label: 'All', value: 'ALL' },
  { label: 'Academic', value: FacilityCategory.ACADEMIC_BUILDING },
  { label: 'Departments', value: FacilityCategory.DEPARTMENT },
  { label: 'Labs', value: FacilityCategory.LAB },
  { label: 'Libraries', value: FacilityCategory.LIBRARY },
  { label: 'Canteens', value: FacilityCategory.CANTEEN },
  { label: 'Sports', value: FacilityCategory.SPORTS },
  { label: 'Hostels', value: FacilityCategory.HOSTEL },
  { label: 'Admin', value: FacilityCategory.ADMINISTRATION },
  { label: 'Medical', value: FacilityCategory.MEDICAL },
  { label: 'Services', value: FacilityCategory.SERVICE },
  { label: 'Other', value: FacilityCategory.OTHER },
];

export const SearchScreen: React.FC<SearchScreenProps> = ({
  onSelectDestination,
  onOpenLocation,
}) => {
  const { accessToken } = useAuth();

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<FacilityCategory | 'ALL'>('ALL');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performSearch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const q = query.trim();

      // Fetch from both building location API and Directory facilities API
      const [buildingsRes, directoryRes] = await Promise.all([
        selectedCategory === 'ALL' || selectedCategory === FacilityCategory.ACADEMIC_BUILDING
          ? searchCampusLocations(q).catch(() => [] as BuildingLocation[])
          : Promise.resolve([] as BuildingLocation[]),
        DirectoryApi.searchDirectory(
          {
            q: q || undefined,
            category: selectedCategory === 'ALL' ? undefined : selectedCategory,
            limit: 100,
          },
          accessToken || undefined,
        ).catch(() => ({ items: [] as DirectoryFacility[], total: 0 })),
      ]);

      const items: SearchResultItem[] = [];

      // 1. Add Directory Facilities
      for (const fac of directoryRes.items) {
        items.push({
          id: `fac-${fac.id}`,
          rawFacilityId: fac.id,
          name: fac.name,
          code: fac.code,
          categoryLabel: fac.category.replace(/_/g, ' '),
          type: 'FACILITY',
          description: fac.description,
          departments: fac.departments,
          verificationStatus: fac.verificationStatus,
          buildingId: fac.buildingId,
          needsReview: Boolean(fac.needsReview || fac.building?.needsReview),
          navigationAvailable:
            !fac.needsReview &&
            !fac.building?.needsReview &&
            Boolean(fac.buildingId) &&
            fac.navigationAvailable,
        });
      }

      // 2. Add Campus Buildings (avoid duplicate if already present)
      for (const bldg of buildingsRes) {
        const exists = items.some(
          (i) => i.code?.toLowerCase() === bldg.code.toLowerCase() || i.name === bldg.name,
        );
        if (!exists) {
          items.push({
            id: `bldg-${bldg.id}`,
            name: bldg.name,
            code: bldg.code,
            categoryLabel: 'BUILDING',
            type: 'BUILDING',
            description: bldg.description,
            departments: bldg.departmentNames,
            verificationStatus: bldg.verificationStatus,
            buildingId: bldg.id,
            needsReview: Boolean(bldg.needsReview),
            navigationAvailable: isBuildingNavigable(bldg),
          });
        }
      }

      setResults(items);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Search failed';
      setError(msg);
      setResults([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [query, selectedCategory, accessToken]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    performSearch();
  }, [performSearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      performSearch();
    }, 200);
    return () => clearTimeout(timer);
  }, [performSearch]);

  const handleItemPress = (item: SearchResultItem) => {
    if (onOpenLocation) {
      if (item.type === 'FACILITY' && item.rawFacilityId) {
        onOpenLocation(item.buildingId || item.id, item.rawFacilityId);
      } else if (item.buildingId) {
        onOpenLocation(item.buildingId);
      }
    } else if (onSelectDestination && item.navigationAvailable && !item.needsReview && item.buildingId) {
      onSelectDestination(item.buildingId);
    }
  };

  const renderItem = ({ item }: { item: SearchResultItem }) => {
    const isVerified = item.verificationStatus === LocationVerificationStatus.VERIFIED;
    const navStatus = getItemNavigationStatus({
      needsReview: item.needsReview,
      hasBuildingLink: Boolean(item.buildingId),
      navigationAvailable: item.navigationAvailable,
    });

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => handleItemPress(item)}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`Location: ${item.name}`}
        testID={`search-result-${item.id}`}
      >
        <View style={styles.cardHeader}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <View style={styles.typeRow}>
              <Text style={styles.categoryBadge}>{item.categoryLabel}</Text>
              {item.code ? <Text style={styles.codeText}>• {item.code}</Text> : null}
            </View>
            <Text style={styles.itemName}>{item.name}</Text>
          </View>

          <View style={[styles.badge, isVerified && !navStatus.badgeLabel ? styles.badgeVerified : styles.badgeUnverified]}>
            <Text
              style={[
                styles.badgeText,
                isVerified && !navStatus.badgeLabel ? styles.badgeVerifiedText : styles.badgeUnverifiedText,
              ]}
            >
              {navStatus.badgeLabel === 'Needs review'
                ? '⚠ Needs review'
                : navStatus.badgeLabel === 'No building linked'
                  ? '⚠ No building linked'
                  : isVerified
                    ? '✓ Verified'
                    : '⚠ Unverified'}
            </Text>
          </View>
        </View>

        {item.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {item.description}
          </Text>
        ) : null}

        {item.departments && item.departments.length > 0 ? (
          <Text style={styles.departments} numberOfLines={1}>
            Depts: {item.departments.join(', ')}
          </Text>
        ) : null}

        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.detailsBtn} onPress={() => handleItemPress(item)}>
            <Text style={styles.detailsBtnText}>View Details</Text>
          </TouchableOpacity>

          {navStatus.canNavigate && (
            <TouchableOpacity
              style={styles.navBtn}
              onPress={() => {
                if (item.buildingId && onSelectDestination) {
                  onSelectDestination(item.buildingId);
                }
              }}
            >
              <Text style={styles.navBtnText}>🧭 Navigate</Text>
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Search Header */}
      <View style={styles.searchHeader}>
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.input}
            placeholder="Search institutes, labs, libraries, canteens..."
            placeholderTextColor="#94A3B8"
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            testID="search-input"
          />
          {query.length > 0 && (
            <TouchableOpacity
              onPress={() => setQuery('')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={styles.clearBtn}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Category Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterContent}
        >
          {CATEGORY_FILTERS.map((cat) => (
            <TouchableOpacity
              key={cat.value}
              style={[styles.filterChip, selectedCategory === cat.value && styles.filterChipActive]}
              onPress={() => setSelectedCategory(cat.value)}
              testID={`filter-${cat.value.toLowerCase()}`}
            >
              <Text
                style={[
                  styles.filterText,
                  selectedCategory === cat.value && styles.filterTextActive,
                ]}
              >
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Results List */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#1E3A8A" />
          <Text style={styles.loadingText}>Searching campus...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={performSearch}>
            <Text style={styles.retryText}>Retry Search</Text>
          </TouchableOpacity>
        </View>
      ) : results.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyTitle}>No campus locations found</Text>
          <Text style={styles.emptySub}>
            {query.trim()
              ? `No places found matching "${query}". Try searching by department or building name.`
              : 'No verified locations available in this category yet.'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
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
  searchHeader: {
    backgroundColor: '#FFFFFF',
    paddingTop: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    marginHorizontal: 16,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchIcon: {
    fontSize: 15,
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    padding: 0,
  },
  clearBtn: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '700',
    paddingHorizontal: 6,
  },
  filterScroll: {
    marginTop: 10,
  },
  filterContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginRight: 6,
  },
  filterChipActive: {
    backgroundColor: '#1E3A8A',
    borderColor: '#1E3A8A',
  },
  filterText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  categoryBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284C7',
    textTransform: 'uppercase',
  },
  codeText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
    marginLeft: 4,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 20,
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
  description: {
    fontSize: 13,
    color: '#475569',
    marginTop: 6,
    lineHeight: 18,
  },
  departments: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 6,
    fontStyle: 'italic',
  },
  actionRow: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 8,
  },
  detailsBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  detailsBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  navBtn: {
    flex: 1,
    backgroundColor: '#1E3A8A',
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  navBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: '#64748B',
  },
  errorText: {
    fontSize: 14,
    color: '#DC2626',
    textAlign: 'center',
    marginBottom: 12,
  },
  retryBtn: {
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 6,
  },
  emptySub: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 19,
  },
});
