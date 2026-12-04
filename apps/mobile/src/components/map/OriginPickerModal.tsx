import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView } from 'react-native';
import { BuildingLocation, FacilityCapabilityStatus } from '@campusnav/shared';

export interface OriginPickerModalProps {
  visible: boolean;
  gpsAvailable: boolean;
  locations: BuildingLocation[];
  promptMessage?: string | null;
  onSelectLiveGps: () => void;
  onSelectGate: (gateId: string) => void;
  onSelectBuilding: (building: BuildingLocation) => void;
  onClose: () => void;
}

export const OriginPickerModal: React.FC<OriginPickerModalProps> = ({
  visible,
  gpsAvailable,
  locations,
  promptMessage,
  onSelectLiveGps,
  onSelectGate,
  onSelectBuilding,
  onClose,
}) => {
  const reachableBuildings = locations.filter(
    (b) =>
      !b.needsReview &&
      b.capabilityStatus !== FacilityCapabilityStatus.BLOCKED_NO_TRACEABLE_PATH,
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card} testID="origin-picker-modal">
          <View style={styles.header}>
            <Text style={styles.title}>Select Starting Point</Text>
            <TouchableOpacity onPress={onClose} testID="close-origin-modal-btn">
              <Text style={styles.closeText}>Cancel</Text>
            </TouchableOpacity>
          </View>

          {promptMessage && <Text style={styles.promptText}>{promptMessage}</Text>}

          <ScrollView>
            <TouchableOpacity
              style={[styles.optionRow, !gpsAvailable && styles.optionDisabled]}
              disabled={!gpsAvailable}
              onPress={onSelectLiveGps}
              testID="origin-option-gps"
            >
              <Text style={styles.optionTitle}>
                {gpsAvailable ? 'Use Live GPS Location' : 'Live GPS Unavailable'}
              </Text>
              <Text style={styles.optionSub}>
                {gpsAvailable
                  ? 'Uses current device position in RAM only'
                  : 'Pick Main Gate or a reachable building below'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.optionRow}
              onPress={() => onSelectGate('GATE-01')}
              testID="origin-option-gate-01"
            >
              <Text style={styles.optionTitle}>Main Campus Gate (GATE-01)</Text>
              <Text style={styles.optionSub}>Public pedestrian entrance on Changa-Vadtal Rd</Text>
            </TouchableOpacity>

            <Text style={styles.sectionLabel}>Reachable Campus Buildings</Text>
            {reachableBuildings.map((b) => (
              <TouchableOpacity
                key={b.id}
                style={styles.optionRow}
                onPress={() => onSelectBuilding(b)}
                testID={`origin-option-bldg-${b.id}`}
              >
                <Text style={styles.optionTitle}>
                  {b.code} — {b.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 18,
    maxHeight: '75%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: { fontSize: 17, fontWeight: '700', color: '#0F172A' },
  closeText: { fontSize: 14, fontWeight: '700', color: '#64748B' },
  promptText: {
    fontSize: 13,
    color: '#B45309',
    backgroundColor: '#FFFBEB',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginTop: 10,
    marginBottom: 6,
  },
  optionRow: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  optionDisabled: { opacity: 0.55 },
  optionTitle: { fontSize: 14, fontWeight: '600', color: '#0F172A' },
  optionSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
});
