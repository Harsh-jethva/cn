import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Modal,
  ScrollView,
} from 'react-native';
import { CampusEvent, EventVisibility } from '@campusnav/shared';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EventApi } from '../services/event.api';
import { useAuth } from '../state/auth.context';
import { getItemNavigationStatus } from '../utils/navigation-eligibility';

interface EventListScreenProps {
  onSelectDestination?: (locationId: string) => void;
}

type FilterMode = 'ALL' | 'UPCOMING' | 'TODAY';

function formatEventDateTime(startIso: string, endIso: string): string {
  try {
    const start = new Date(startIso);
    const end = new Date(endIso);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return 'Date TBD';

    const dateStr = start.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    const startTimeStr = start.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    const endTimeStr = end.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });

    return `${dateStr} • ${startTimeStr} – ${endTimeStr}`;
  } catch {
    return 'Date TBD';
  }
}

export const EventListScreen: React.FC<EventListScreenProps> = ({ onSelectDestination }) => {
  const { accessToken } = useAuth();
  const insets = useSafeAreaInsets();
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterMode, setFilterMode] = useState<FilterMode>('ALL');
  const [selectedEvent, setSelectedEvent] = useState<CampusEvent | null>(null);

  const fetchEvents = useCallback(async () => {
    setError(null);
    try {
      const queryParams: Record<string, unknown> = {};
      if (searchQuery.trim().length > 0) {
        queryParams['search'] = searchQuery.trim();
      }
      if (filterMode === 'UPCOMING' || filterMode === 'TODAY') {
        queryParams['upcoming'] = true;
      }

      const data = await EventApi.listEvents(queryParams, accessToken || undefined);

      let filteredData = data;
      if (filterMode === 'TODAY') {
        const todayStr = new Date().toDateString();
        filteredData = data.filter((e) => new Date(e.startAt).toDateString() === todayStr);
      }

      setEvents(filteredData);
    } catch (err: unknown) {
      setError((err as Error).message || 'Failed to load campus events.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [accessToken, searchQuery, filterMode]);

  useEffect(() => {
    setIsLoading(true);
    fetchEvents();
  }, [fetchEvents]);

  const onRefresh = () => {
    setIsRefreshing(true);
    fetchEvents();
  };

  const handleNavigateToEvent = (event: CampusEvent) => {
    const navStatus = getItemNavigationStatus({
      needsReview: event.needsReview || event.location?.needsReview,
      hasBuildingLink: Boolean(event.locationId),
      navigationAvailable: event.navigationAvailable,
    });
    if (!navStatus.canNavigate) return;
    setSelectedEvent(null);
    if (onSelectDestination) {
      onSelectDestination(event.locationId);
    }
  };

  const renderEventCard = ({ item }: { item: CampusEvent }) => {
    const dateTimeStr = formatEventDateTime(item.startAt, item.endAt);
    const locationName = item.location ? item.location.name : item.locationId;

    return (
      <TouchableOpacity
        style={styles.eventCard}
        onPress={() => setSelectedEvent(item)}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={`Event: ${item.title}`}
        testID={`event-card-${item.id}`}
      >
        <View style={styles.cardHeader}>
          <View style={styles.titleContainer}>
            <Text style={styles.eventTitle} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={styles.eventOrganizer} numberOfLines={1}>
              {item.organizer}
            </Text>
          </View>
          {item.visibility === EventVisibility.STUDENTS_ONLY && (
            <View style={styles.studentBadge}>
              <Text style={styles.studentBadgeText}>Students Only</Text>
            </View>
          )}
        </View>

        <View style={styles.cardMetaRow}>
          <Text style={styles.metaIcon}>📅</Text>
          <Text style={styles.metaText}>{dateTimeStr}</Text>
        </View>

        <View style={styles.cardMetaRow}>
          <Text style={styles.metaIcon}>📍</Text>
          <Text style={styles.metaText} numberOfLines={1}>
            {locationName}
          </Text>
        </View>

        <View style={styles.cardFooter}>
          {(() => {
            const navStatus = getItemNavigationStatus({
              needsReview: item.needsReview || item.location?.needsReview,
              hasBuildingLink: Boolean(item.locationId),
              navigationAvailable: item.navigationAvailable,
            });
            if (navStatus.canNavigate) {
              return (
                <View style={styles.navAvailablePill}>
                  <Text style={styles.navAvailableText}>✓ Navigation Ready</Text>
                </View>
              );
            }
            return (
              <View style={styles.navUnavailablePill}>
                <Text style={styles.navUnavailableText}>
                  ⚠ {navStatus.badgeLabel || 'Navigation Unavailable'}
                </Text>
              </View>
            );
          })()}
          <Text style={styles.viewDetailsText}>View Details →</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header Search & Filter Bar */}
      <View style={[styles.searchSection, { paddingTop: insets.top + 10 }]}>
        <View style={styles.searchInputContainer}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search campus events or clubs..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            testID="event-search-input"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              style={styles.clearSearchBtn}
              accessibilityLabel="Clear Search"
            >
              <Text style={styles.clearSearchText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Filter Chips */}
        <View style={styles.filterChipsRow}>
          <TouchableOpacity
            style={[styles.filterChip, filterMode === 'ALL' && styles.filterChipActive]}
            onPress={() => setFilterMode('ALL')}
            testID="filter-all"
          >
            <Text
              style={[styles.filterChipText, filterMode === 'ALL' && styles.filterChipTextActive]}
            >
              All Events
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterChip, filterMode === 'UPCOMING' && styles.filterChipActive]}
            onPress={() => setFilterMode('UPCOMING')}
            testID="filter-upcoming"
          >
            <Text
              style={[
                styles.filterChipText,
                filterMode === 'UPCOMING' && styles.filterChipTextActive,
              ]}
            >
              Upcoming
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.filterChip, filterMode === 'TODAY' && styles.filterChipActive]}
            onPress={() => setFilterMode('TODAY')}
            testID="filter-today"
          >
            <Text
              style={[styles.filterChipText, filterMode === 'TODAY' && styles.filterChipTextActive]}
            >
              Today
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Content State Handling */}
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#1E3A8A" testID="events-loading" />
          <Text style={styles.loadingText}>Loading CHARUSAT Events...</Text>
        </View>
      ) : error ? (
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={fetchEvents}
            accessibilityRole="button"
            accessibilityLabel="Retry"
            testID="events-retry-btn"
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : events.length === 0 ? (
        <View style={styles.centerContainer} testID="events-empty">
          <Text style={styles.emptyIcon}>📅</Text>
          <Text style={styles.emptyTitle}>No Events Found</Text>
          <Text style={styles.emptySubtitle}>
            {searchQuery
              ? `No events matching "${searchQuery}".`
              : 'There are currently no scheduled campus events matching your filter.'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={events}
          renderItem={renderEventCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} colors={['#1E3A8A']} />
          }
          testID="events-list"
        />
      )}

      {/* Event Details Modal */}
      {selectedEvent && (
        <Modal
          visible={true}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setSelectedEvent(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard} testID="event-details-modal">
              <View style={styles.modalHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>{selectedEvent.title}</Text>
                  <Text style={styles.modalOrganizer}>Organized by {selectedEvent.organizer}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => setSelectedEvent(null)}
                  style={styles.modalCloseBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Close Details"
                  testID="event-modal-close-btn"
                >
                  <Text style={styles.modalCloseText}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody}>
                {selectedEvent.visibility === EventVisibility.STUDENTS_ONLY && (
                  <View style={styles.modalStudentBadge}>
                    <Text style={styles.modalStudentBadgeText}>
                      🔒 Restricted to CHARUSAT Students
                    </Text>
                  </View>
                )}

                <View style={styles.modalSection}>
                  <Text style={styles.sectionLabel}>Date & Time</Text>
                  <Text style={styles.sectionValue}>
                    {formatEventDateTime(selectedEvent.startAt, selectedEvent.endAt)}
                  </Text>
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.sectionLabel}>Campus Location</Text>
                  <Text style={styles.sectionValue}>
                    {selectedEvent.location
                      ? selectedEvent.location.name
                      : selectedEvent.locationId}
                  </Text>
                  {selectedEvent.location && (
                    <Text style={styles.locationCodeText}>
                      Building Code: {selectedEvent.location.code} • Status:{' '}
                      {selectedEvent.location.verificationStatus}
                    </Text>
                  )}
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.sectionLabel}>About Event</Text>
                  <Text style={styles.descriptionText}>{selectedEvent.description}</Text>
                </View>

                {/* Navigation Status & Action */}
                <View style={styles.navigationSection}>
                  {(() => {
                    const modalNav = getItemNavigationStatus({
                      needsReview: selectedEvent.needsReview || selectedEvent.location?.needsReview,
                      hasBuildingLink: Boolean(selectedEvent.locationId),
                      navigationAvailable: selectedEvent.navigationAvailable,
                    });
                    if (modalNav.canNavigate) {
                      return (
                        <View>
                          <TouchableOpacity
                            style={styles.navigateButton}
                            onPress={() => handleNavigateToEvent(selectedEvent)}
                            accessibilityRole="button"
                            accessibilityLabel="Navigate to Event Location"
                            testID="event-navigate-btn"
                          >
                            <Text style={styles.navigateButtonText}>📍 Navigate to Event Venue</Text>
                          </TouchableOpacity>
                          <Text style={styles.navDisclaimer}>
                            Directs you to verified exterior pedestrian entrances at CHARUSAT.
                          </Text>
                        </View>
                      );
                    }
                    return (
                      <View style={styles.navUnavailableWarningBox} testID="nav-unavailable-warning">
                        <Text style={styles.navWarningTitle}>
                          ⚠ {modalNav.badgeLabel || 'Navigation Unavailable'}
                        </Text>
                        <Text style={styles.navWarningText}>
                          {modalNav.badgeLabel === 'Needs review'
                            ? 'This event venue is flagged for review and cannot be routed to yet.'
                            : modalNav.badgeLabel === 'No building linked'
                              ? 'No canonical campus building is linked to this event yet.'
                              : 'Navigation is currently unavailable because this event location has not been verified for pedestrian routing.'}
                        </Text>
                      </View>
                    );
                  })()}
                </View>
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  searchSection: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  clearSearchBtn: {
    padding: 6,
  },
  clearSearchText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '700',
  },
  filterChipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  filterChipActive: {
    backgroundColor: '#1E3A8A',
  },
  filterChipText: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    color: '#64748B',
    fontSize: 14,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 12,
  },
  eventCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  titleContainer: {
    flex: 1,
    marginRight: 8,
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 22,
  },
  eventOrganizer: {
    fontSize: 13,
    color: '#0284C7',
    fontWeight: '600',
    marginTop: 2,
  },
  studentBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  studentBadgeText: {
    fontSize: 11,
    color: '#1D4ED8',
    fontWeight: '700',
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  metaIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  metaText: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '500',
    flex: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  navAvailablePill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  navAvailableText: {
    fontSize: 11,
    color: '#15803D',
    fontWeight: '700',
  },
  navUnavailablePill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  navUnavailableText: {
    fontSize: 11,
    color: '#B45309',
    fontWeight: '700',
  },
  viewDetailsText: {
    fontSize: 13,
    color: '#1E3A8A',
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalOrganizer: {
    fontSize: 13,
    color: '#0284C7',
    fontWeight: '600',
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  modalCloseText: {
    fontSize: 16,
    color: '#64748B',
    fontWeight: '700',
  },
  modalBody: {
    marginTop: 14,
  },
  modalStudentBadge: {
    backgroundColor: '#EFF6FF',
    padding: 8,
    borderRadius: 8,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  modalStudentBadgeText: {
    fontSize: 12,
    color: '#1D4ED8',
    fontWeight: '600',
    textAlign: 'center',
  },
  modalSection: {
    marginBottom: 14,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  sectionValue: {
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '600',
  },
  locationCodeText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  descriptionText: {
    fontSize: 14,
    color: '#334155',
    lineHeight: 20,
  },
  navigationSection: {
    marginTop: 10,
    marginBottom: 20,
  },
  navigateButton: {
    backgroundColor: '#1E3A8A',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  navigateButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  navDisclaimer: {
    fontSize: 11,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 6,
  },
  navUnavailableWarningBox: {
    backgroundColor: '#FEF3C7',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  navWarningTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#B45309',
    marginBottom: 4,
  },
  navWarningText: {
    fontSize: 13,
    color: '#92400E',
    lineHeight: 18,
  },
});
