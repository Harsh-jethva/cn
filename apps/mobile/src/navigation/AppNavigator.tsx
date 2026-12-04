import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, BackHandler } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HomeScreen } from '../screens/HomeScreen';
import { SearchScreen } from '../screens/SearchScreen';
import { EventListScreen } from '../screens/EventListScreen';
import { NavigationScreen } from '../screens/NavigationScreen';
import { LocationDetailScreen } from '../screens/LocationDetailScreen';
import { SavedScreen } from '../screens/SavedScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { CampusNavBottomNavIcon } from '../components/CampusIcons';
import { CampusEvent } from '@campusnav/shared';
import { useAuth } from '../state/auth.context';
import { colors } from '../theme/theme';

export type TabName = 'home' | 'map' | 'events' | 'saved' | 'profile';

export type SubScreen =
  | 'search'
  | 'locationDetail'
  | 'login'
  | 'register'
  | null;

export const AppNavigator: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabName>('home');
  const [subScreen, setSubScreen] = useState<SubScreen>(null);

  // Detail / Navigation parameters
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | undefined>(undefined);
  const [isNavigatingActive, setIsNavigatingActive] = useState<boolean>(false);
  const [exitNavigationSignal, setExitNavigationSignal] = useState<number>(0);

  const { isAuthenticated } = useAuth();
  const insets = useSafeAreaInsets();
  const bottomInset = insets.bottom;

  // Auto-redirect if auth changes
  useEffect(() => {
    if (isAuthenticated && (subScreen === 'login' || subScreen === 'register')) {
      setSubScreen(null);
      setActiveTab('profile');
    }
  }, [isAuthenticated, subScreen]);

  // Android hardware back button handling
  useEffect(() => {
    const onBackPress = () => {
      if (isNavigatingActive) {
        setIsNavigatingActive(false);
        setExitNavigationSignal((n) => n + 1);
        return true;
      }
      if (subScreen !== null) {
        setSubScreen(null);
        return true;
      }
      if (activeTab !== 'home') {
        setActiveTab('home');
        return true;
      }
      return false; // Allow app to exit
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [isNavigatingActive, subScreen, activeTab]);

  const handleStartNavigationToBuilding = (locationId: string) => {
    setSelectedLocationId(locationId);
    setSelectedFacilityId(undefined);
    setSubScreen(null);
    setActiveTab('map');
  };

  const handleOpenLocation = (locationId: string, facilityId?: string) => {
    setSelectedLocationId(locationId);
    setSelectedFacilityId(facilityId);
    setSubScreen('locationDetail');
  };

  const handleOpenEvent = (event: CampusEvent) => {
    if (event.locationId) {
      handleOpenLocation(event.locationId);
    }
  };

  const renderCurrentView = () => {
    // 1. Sub-screens / Modals
    if (subScreen === 'locationDetail' && selectedLocationId) {
      return (
        <LocationDetailScreen
          locationId={selectedLocationId}
          facilityId={selectedFacilityId}
          onGoBack={() => setSubScreen(null)}
          onStartNavigation={(bldgId) => {
            handleStartNavigationToBuilding(bldgId);
          }}
        />
      );
    }

    if (subScreen === 'search') {
      return (
        <SearchScreen
          onSelectDestination={handleStartNavigationToBuilding}
          onOpenLocation={handleOpenLocation}
        />
      );
    }

    if (subScreen === 'login') {
      return (
        <LoginScreen
          onNavigateRegister={() => setSubScreen('register')}
          onLoginSuccess={() => {
            setSubScreen(null);
            setActiveTab('profile');
          }}
        />
      );
    }

    if (subScreen === 'register') {
      return <RegisterScreen onNavigateLogin={() => setSubScreen('login')} />;
    }

    // 2. Primary 5 Bottom Tabs
    switch (activeTab) {
      case 'home':
        return (
          <HomeScreen
            onNavigateToTab={(tab) => {
              if (tab === 'search') {
                setSubScreen('search');
              } else {
                setSubScreen(null);
                setActiveTab(tab as TabName);
              }
            }}
            onOpenLocation={(locId) => handleOpenLocation(locId)}
            onOpenEvent={handleOpenEvent}
            onStartNavigateToBuilding={handleStartNavigationToBuilding}
            onNavigateLogin={() => setSubScreen('login')}
          />
        );

      case 'map':
        return (
          <NavigationScreen
            initialDestinationId={selectedLocationId}
            exitNavigationSignal={exitNavigationSignal}
            onClearDestination={() => setSelectedLocationId(null)}
            onActiveNavChange={(isActive) => setIsNavigatingActive(isActive)}
            onOpenLocationDetails={(locId) => handleOpenLocation(locId)}
          />
        );

      case 'events':
        return (
          <EventListScreen
            onSelectDestination={(locId) => {
              handleStartNavigationToBuilding(locId);
            }}
          />
        );

      case 'saved':
        return (
          <SavedScreen
            onOpenLocation={handleOpenLocation}
            onNavigateToLocation={handleStartNavigationToBuilding}
            onExploreCampus={() => setSubScreen('search')}
          />
        );

      case 'profile':
        return (
          <ProfileScreen
            onNavigateLogin={() => setSubScreen('login')}
            onNavigateRegister={() => setSubScreen('register')}
            onNavigateSaved={() => {
              setSubScreen(null);
              setActiveTab('saved');
            }}
          />
        );
    }
  };

  // Hide bottom bar during active turn-by-turn navigation or full-screen sub-screens
  const shouldShowBottomBar =
    !isNavigatingActive &&
    subScreen !== 'login' &&
    subScreen !== 'register' &&
    subScreen !== 'locationDetail';

  const isHomeActive = activeTab === 'home' && !subScreen;
  const isMapActive = activeTab === 'map' && !subScreen;
  const isEventsActive = activeTab === 'events' && !subScreen;
  const isSavedActive = activeTab === 'saved' && !subScreen;
  const isProfileActive = activeTab === 'profile' && !subScreen;

  return (
    <View style={styles.container}>
      {/* Main Screen Content */}
      <View style={styles.content}>{renderCurrentView()}</View>

      {/* Persistent 5 Bottom Tabs with CampusIcons & Active Transitions */}
      {shouldShowBottomBar && (
        <View
          style={[
            styles.tabBar,
            { paddingBottom: Math.max(bottomInset, 6), minHeight: 56 + Math.max(bottomInset, 6) },
          ]}
        >
          <TouchableOpacity
            style={styles.tabItem}
            onPress={() => {
              setSubScreen(null);
              setActiveTab('home');
            }}
            accessibilityRole="button"
            accessibilityLabel="Home Tab"
            testID="tab-home"
            activeOpacity={0.75}
          >
            <View style={styles.iconWrapper}>
              <CampusNavBottomNavIcon name="home" focused={isHomeActive} />
            </View>
            <Text style={[styles.tabText, isHomeActive && styles.activeTabText]}>Home</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tabItem}
            onPress={() => {
              setSubScreen(null);
              setActiveTab('map');
            }}
            accessibilityRole="button"
            accessibilityLabel="Map Tab"
            testID="tab-map"
            activeOpacity={0.75}
          >
            <View style={styles.iconWrapper}>
              <CampusNavBottomNavIcon name="map" focused={isMapActive} />
            </View>
            <Text style={[styles.tabText, isMapActive && styles.activeTabText]}>Map</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tabItem}
            onPress={() => {
              setSubScreen(null);
              setActiveTab('events');
            }}
            accessibilityRole="button"
            accessibilityLabel="Events Tab"
            testID="tab-events"
            activeOpacity={0.75}
          >
            <View style={styles.iconWrapper}>
              <CampusNavBottomNavIcon name="events" focused={isEventsActive} />
            </View>
            <Text style={[styles.tabText, isEventsActive && styles.activeTabText]}>Events</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tabItem}
            onPress={() => {
              setSubScreen(null);
              setActiveTab('saved');
            }}
            accessibilityRole="button"
            accessibilityLabel="Saved Tab"
            testID="tab-saved"
            activeOpacity={0.75}
          >
            <View style={styles.iconWrapper}>
              <CampusNavBottomNavIcon name="saved" focused={isSavedActive} />
            </View>
            <Text style={[styles.tabText, isSavedActive && styles.activeTabText]}>Saved</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tabItem}
            onPress={() => {
              setSubScreen(null);
              setActiveTab('profile');
            }}
            accessibilityRole="button"
            accessibilityLabel="Profile Tab"
            testID="tab-profile"
            activeOpacity={0.75}
          >
            <View style={styles.iconWrapper}>
              <CampusNavBottomNavIcon name="profile" focused={isProfileActive} />
            </View>
            <Text style={[styles.tabText, isProfileActive && styles.activeTabText]}>Profile</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    minHeight: 56,
  },
  iconWrapper: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabText: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '500',
    marginTop: 4,
  },
  activeTabText: {
    color: colors.primary,
  },
});
