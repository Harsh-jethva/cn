import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useAuth } from '../state/auth.context';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { savedPlacesService } from '../services/saved-places.service';

interface ProfileScreenProps {
  onNavigateLogin?: () => void;
  onNavigateRegister?: () => void;
  onNavigateSaved?: () => void;
}

function getInitials(name?: string): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  const first = parts[0] || '';
  if (!first) return 'U';
  if (parts.length === 1) {
    return first.substring(0, 2).toUpperCase();
  }
  const last = parts[parts.length - 1] || '';
  if (!last) return first.substring(0, 2).toUpperCase();
  return (first.charAt(0) + last.charAt(0)).toUpperCase();
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  onNavigateLogin,
  onNavigateRegister,
  onNavigateSaved,
}) => {
  const {
    user,
    logout,
    refreshProfile,
    isLoading,
  } = useAuth();
  const insets = useSafeAreaInsets();
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [savedCount, setSavedCount] = useState<number>(0);

  useEffect(() => {
    savedPlacesService
      .getSavedPlacesCount()
      .then(setSavedCount)
      .catch(() => {});
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshProfile();
      const count = await savedPlacesService.getSavedPlacesCount();
      setSavedCount(count);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      Alert.alert('Logout Error', 'Session cleared locally.');
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.contentContainer, { paddingTop: insets.top + 16 }]}
    >
      {/* If Authenticated: Profile Header */}
      {user ? (
        <View style={styles.profileHeaderCard}>
          <View style={styles.avatarCircle} testID="profile-avatar">
            <Text style={styles.avatarText}>{getInitials(user.fullName)}</Text>
          </View>

          <Text style={styles.userName} testID="profile-full-name">
            {user.fullName}
          </Text>
          <Text style={styles.userEmail} testID="profile-email">
            {user.email}
          </Text>

          <View style={styles.roleChip}>
            <Text style={styles.roleChipText}>Role: {user.role}</Text>
          </View>
        </View>
      ) : (
        /* Guest Mode Card */
        <View style={styles.guestCard}>
          <Text style={styles.guestIcon}>👤</Text>
          <Text style={styles.guestTitle}>Browsing as Guest</Text>
          <Text style={styles.guestSubtitle}>
            Log in with your CHARUSAT student credentials to unlock verified live pedestrian
            navigation and custom preferences.
          </Text>

          <View style={styles.guestBtnRow}>
            {onNavigateLogin && (
              <TouchableOpacity style={styles.loginBtn} onPress={onNavigateLogin}>
                <Text style={styles.loginBtnText}>Log In</Text>
              </TouchableOpacity>
            )}

            {onNavigateRegister && (
              <TouchableOpacity style={styles.registerBtn} onPress={onNavigateRegister}>
                <Text style={styles.registerBtnText}>Create Account</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Shortcuts Section */}
      {onNavigateSaved && (
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Campus Shortcuts</Text>
          <TouchableOpacity style={styles.menuRow} onPress={onNavigateSaved}>
            <Text style={styles.menuLabel}>★ Saved Campus Places</Text>
            <Text style={styles.menuValue}>{savedCount} saved →</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* About & System Info */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>About CampusNav</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Institution</Text>
          <Text style={styles.infoValue}>CHARUSAT University, Changa</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>System Version</Text>
          <Text style={styles.infoValue}>CampusNav v0.1.0 (Phase 7B)</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Privacy Model</Text>
          <Text style={styles.infoValue}>Ephemeral live GPS (No persistent history)</Text>
        </View>
      </View>

      {/* Actions */}
      {user && (
        <View style={styles.actionSection}>
          <TouchableOpacity
            style={styles.refreshButton}
            onPress={handleRefresh}
            disabled={isRefreshing || isLoading}
          >
            {isRefreshing ? (
              <ActivityIndicator size="small" color="#1E3A8A" />
            ) : (
              <Text style={styles.refreshButtonText}>🔄 Sync Account State</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Text style={styles.logoutButtonText}>Log Out of CampusNav</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  contentContainer: {
    padding: 16,
  },
  profileHeaderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 2,
  },
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#1E3A8A',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  userEmail: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 8,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 6,
  },
  badgeVerified: {
    backgroundColor: '#DCFCE7',
  },
  badgeUnverified: {
    backgroundColor: '#FEF3C7',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  badgeTextVerified: {
    color: '#15803D',
  },
  badgeTextUnverified: {
    color: '#B45309',
  },
  roleChip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 4,
  },
  roleChipText: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '600',
  },
  guestCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  guestIcon: {
    fontSize: 40,
    marginBottom: 8,
  },
  guestTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  guestSubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 6,
    marginBottom: 16,
  },
  guestBtnRow: {
    flexDirection: 'row',
    gap: 12,
  },
  loginBtn: {
    backgroundColor: '#1E3A8A',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  loginBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  registerBtn: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  registerBtnText: {
    color: '#334155',
    fontWeight: '700',
    fontSize: 14,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  menuRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  menuLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  menuSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  menuValue: {
    fontSize: 13,
    color: '#1E3A8A',
    fontWeight: '700',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  infoLabel: {
    fontSize: 13,
    color: '#64748B',
  },
  infoValue: {
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '600',
  },
  actionSection: {
    gap: 10,
  },
  refreshButton: {
    backgroundColor: '#F1F5F9',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  refreshButtonText: {
    color: '#1E3A8A',
    fontWeight: '700',
    fontSize: 13,
  },
  logoutButton: {
    backgroundColor: '#FEE2E2',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  logoutButtonText: {
    color: '#DC2626',
    fontWeight: '700',
    fontSize: 14,
  },
});
