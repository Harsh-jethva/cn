import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { CampusEvent, BuildingLocation, LocationVerificationStatus } from '@campusnav/shared';
import { EventApi } from '../services/event.api';
import { searchCampusLocations } from '../services/navigation.api';
import { useAuth } from '../state/auth.context';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadows, spacing } from '../theme/theme';
import { isBuildingNavigable } from '../utils/navigation-eligibility';

interface HomeScreenProps {
  onNavigateToTab: (tab: 'home' | 'map' | 'events' | 'saved' | 'profile' | 'search') => void;
  onOpenLocation: (locationId: string) => void;
  onOpenEvent: (event: CampusEvent) => void;
  onStartNavigateToBuilding: (buildingId: string) => void;
  onNavigateLogin?: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onNavigateToTab,
  onOpenLocation,
  onOpenEvent,
  onStartNavigateToBuilding,
  onNavigateLogin,
}) => {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [highlights, setHighlights] = useState<BuildingLocation[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const loadHomeData = useCallback(async () => {
    try {
      setLoading(true);
      const [eventsRes, locationsRes] = await Promise.all([
        EventApi.listEvents({ upcoming: true, limit: 3 }).catch(() => [] as CampusEvent[]),
        searchCampusLocations('', LocationVerificationStatus.VERIFIED).catch(
          () => [] as BuildingLocation[],
        ),
      ]);

      setEvents(eventsRes);
      // Take up to 4 navigable verified buildings as campus highlights
      setHighlights(locationsRes.filter((b) => isBuildingNavigable(b)).slice(0, 4));
    } catch {
      setEvents([]);
      setHighlights([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadHomeData();
  }, [loadHomeData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadHomeData();
  }, [loadHomeData]);

  const formatEventDate = (dateStr: string | Date) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return 'Upcoming';
    }
  };

  return (
    <ScrollView
      style={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />
      }
    >
      {/* Top Welcome & Search Callout (Blue Hero Section) */}
      <View style={[styles.heroSection, { paddingTop: insets.top + spacing.md }]}>
        <View style={styles.heroTopRow}>
          <Text style={styles.greeting}>
            {user ? `Welcome, ${user.fullName?.split(' ')[0] || 'Student'}` : 'CHARUSAT CAMPUSNAV'}
          </Text>
          {user ? (
            <TouchableOpacity
              style={styles.heroUserChip}
              onPress={() => onNavigateToTab('profile')}
              accessibilityRole="button"
              accessibilityLabel={`Profile for ${user.fullName}`}
              testID="header-profile-btn"
            >
              <View style={styles.userInitialsBadge}>
                <Text style={styles.userInitialsText}>
                  {user.fullName?.charAt(0)?.toUpperCase() ||
                    user.email?.charAt(0)?.toUpperCase() ||
                    'U'}
                </Text>
              </View>
              <Text style={styles.userNameHeader} numberOfLines={1}>
                {user.fullName?.split(' ')[0] || user.email?.split('@')[0] || 'User'}
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={() => (onNavigateLogin ? onNavigateLogin() : onNavigateToTab('profile'))}
              style={styles.heroLoginBtn}
              accessibilityRole="button"
              accessibilityLabel="Log In"
              testID="login-header-btn"
            >
              <Text style={styles.heroLoginBtnText}>Log In</Text>
            </TouchableOpacity>
          )}
        </View>
        <Text style={styles.heroQuestion}>Where do you want to go?</Text>

        {/* Search Bar Button */}
        <TouchableOpacity
          style={styles.searchBarBtn}
          onPress={() => onNavigateToTab('search')}
          activeOpacity={0.88}
          accessibilityRole="button"
          accessibilityLabel="Search campus buildings, departments, and facilities"
          testID="home-search-bar"
        >
          <Text style={styles.searchIcon}>🔍</Text>
          <Text style={styles.searchPlaceholder}>
            Search buildings, departments, labs, libraries...
          </Text>
        </TouchableOpacity>
      </View>

      {/* Quick Action Buttons */}
      <View style={styles.quickActionsContainer}>
        <Text style={styles.sectionHeader}>Quick Actions</Text>
        <View style={styles.quickActionsGrid}>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => onNavigateToTab('map')}
            accessibilityRole="button"
            accessibilityLabel="Explore Campus Map"
            testID="quick-action-map"
            activeOpacity={0.75}
          >
            <Text style={styles.actionIcon}>🗺️</Text>
            <Text style={styles.actionTitle}>Campus Map</Text>
            <Text style={styles.actionSub}>Live GPS & Pins</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => onNavigateToTab('search')}
            accessibilityRole="button"
            accessibilityLabel="Campus Directory"
            testID="quick-action-directory"
            activeOpacity={0.75}
          >
            <Text style={styles.actionIcon}>🏛️</Text>
            <Text style={styles.actionTitle}>Directory</Text>
            <Text style={styles.actionSub}>Buildings & Labs</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => onNavigateToTab('events')}
            accessibilityRole="button"
            accessibilityLabel="Campus Events"
            testID="quick-action-events"
            activeOpacity={0.75}
          >
            <Text style={styles.actionIcon}>📅</Text>
            <Text style={styles.actionTitle}>Events</Text>
            <Text style={styles.actionSub}>Symposiums & Fest</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => onNavigateToTab('saved')}
            accessibilityRole="button"
            accessibilityLabel="Saved Places"
            testID="quick-action-saved"
            activeOpacity={0.75}
          >
            <Text style={styles.actionIcon}>★</Text>
            <Text style={styles.actionTitle}>Saved Places</Text>
            <Text style={styles.actionSub}>Your Bookmarks</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Upcoming Campus Events */}
      <View style={styles.sectionContainer}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionHeader}>Upcoming Campus Events</Text>
          <TouchableOpacity onPress={() => onNavigateToTab('events')} activeOpacity={0.7}>
            <Text style={styles.seeAllText}>See all →</Text>
          </TouchableOpacity>
        </View>

        {loading && !refreshing ? (
          <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: 20 }} />
        ) : events.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No upcoming campus events</Text>
            <Text style={styles.emptySub}>
              New university symposiums, hackathons, and activities will appear here.
            </Text>
          </View>
        ) : (
          events.map((evt) => (
            <TouchableOpacity
              key={evt.id}
              style={styles.eventCard}
              onPress={() => onOpenEvent(evt)}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`Event: ${evt.title}`}
            >
              <View style={styles.eventDateBadge}>
                <Text style={styles.eventDateText}>{formatEventDate(evt.startAt)}</Text>
              </View>
              <View style={styles.eventInfo}>
                <Text style={styles.eventTitle} numberOfLines={2}>
                  {evt.title}
                </Text>
                {evt.organizer ? (
                  <Text style={styles.eventOrganizer} numberOfLines={1}>
                    By {evt.organizer}
                  </Text>
                ) : null}
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>

      {/* Verified Campus Highlights */}
      <View style={styles.sectionContainer}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionHeader}>Verified Campus Locations</Text>
          <TouchableOpacity onPress={() => onNavigateToTab('search')} activeOpacity={0.7}>
            <Text style={styles.seeAllText}>Directory →</Text>
          </TouchableOpacity>
        </View>

        {loading && !refreshing ? (
          <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: 20 }} />
        ) : highlights.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No verified campus locations yet</Text>
            <Text style={styles.emptySub}>
              Locations will be available as physical cartography surveys are completed.
            </Text>
          </View>
        ) : (
          highlights.map((bldg) => (
            <View key={bldg.id} style={styles.highlightCard}>
              <View style={styles.highlightHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.highlightTitle}>{bldg.name}</Text>
                  <Text style={styles.highlightCode}>Code: {bldg.code}</Text>
                </View>
                <View style={styles.verifiedTag}>
                  <Text style={styles.verifiedTagText}>✓ Verified</Text>
                </View>
              </View>

              {bldg.description ? (
                <Text style={styles.highlightDesc} numberOfLines={2}>
                  {bldg.description}
                </Text>
              ) : null}

              <View style={styles.highlightActions}>
                <TouchableOpacity
                  style={styles.detailsButton}
                  onPress={() => onOpenLocation(bldg.id)}
                  activeOpacity={0.75}
                >
                  <Text style={styles.detailsButtonText}>Details</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.navButton}
                  onPress={() => onStartNavigateToBuilding(bldg.id)}
                  activeOpacity={0.75}
                >
                  <Text style={styles.navButtonText}>🧭 Navigate</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </View>

      <View style={{ height: 32 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  heroSection: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxl,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    ...shadows.md,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  heroUserChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
    gap: 8,
  },
  userInitialsBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  userInitialsText: {
    color: colors.primary,
    fontWeight: '800',
    fontSize: 11,
  },
  userNameHeader: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    maxWidth: 90,
  },
  heroLoginBtn: {
    backgroundColor: colors.accent,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroLoginBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  greeting: {
    color: '#93C5FD',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  heroQuestion: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    marginTop: 4,
    marginBottom: spacing.lg,
    letterSpacing: -0.3,
  },
  searchBarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    ...shadows.sm,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 10,
  },
  searchPlaceholder: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  quickActionsContainer: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.xl,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.2,
    marginBottom: spacing.md,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  actionCard: {
    width: '48%',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  actionIcon: {
    fontSize: 24,
    marginBottom: spacing.sm,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  actionSub: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
    fontWeight: '500',
  },
  sectionContainer: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.xxl,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 12,
    color: colors.textLight,
    textAlign: 'center',
    lineHeight: 18,
  },
  eventCard: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    ...shadows.sm,
  },
  eventDateBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 70,
  },
  eventDateText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primary,
    textAlign: 'center',
  },
  eventInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    lineHeight: 19,
  },
  eventOrganizer: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
    fontWeight: '500',
  },
  highlightCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  highlightHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  highlightTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
    lineHeight: 20,
  },
  highlightCode: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
    marginTop: 2,
  },
  verifiedTag: {
    backgroundColor: colors.verified.bg,
    borderWidth: 1,
    borderColor: colors.verified.border,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.xs,
  },
  verifiedTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.verified.text,
  },
  highlightDesc: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    lineHeight: 18,
  },
  highlightActions: {
    flexDirection: 'row',
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  detailsButton: {
    flex: 1,
    backgroundColor: colors.surfaceSubtle,
    paddingVertical: 10,
    borderRadius: radius.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  detailsButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  navButton: {
    flex: 1,
    backgroundColor: colors.primary,
    paddingVertical: 10,
    borderRadius: radius.sm,
    alignItems: 'center',
    ...shadows.sm,
  },
  navButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textInverse,
  },
});
