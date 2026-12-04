import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Switch, ScrollView } from 'react-native';
import { LayerVisibility } from './StaticCampusLayers';

export interface MapLegendModalProps {
  visible: boolean;
  layerVisibility: LayerVisibility;
  onToggleLayer: (key: keyof LayerVisibility) => void;
  onClose: () => void;
}

export const MapLegendModal: React.FC<MapLegendModalProps> = ({
  visible,
  layerVisibility,
  onToggleLayer,
  onClose,
}) => {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card} testID="map-legend-modal">
          <View style={styles.header}>
            <Text style={styles.title}>Map Layers & Legend</Text>
            <TouchableOpacity onPress={onClose} testID="close-legend-btn">
              <Text style={styles.closeText}>Done</Text>
            </TouchableOpacity>
          </View>

          <ScrollView>
            <Text style={styles.sectionTitle}>Visible Map Layers</Text>
            {(
              [
                { key: 'footprints', label: 'Building Footprints & Status Badges (22)' },
                { key: 'paths', label: 'Pedestrian Paths (108)' },
                { key: 'gates', label: 'Campus Gates (3)' },
                { key: 'boundary', label: 'Official Campus Boundary (120 acres)' },
              ] as Array<{ key: keyof LayerVisibility; label: string }>
            ).map((item) => (
              <View key={item.key} style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>{item.label}</Text>
                <Switch
                  value={layerVisibility[item.key]}
                  onValueChange={() => onToggleLayer(item.key)}
                  testID={`layer-toggle-${item.key}`}
                />
              </View>
            ))}

            <Text style={[styles.sectionTitle, { marginTop: 14 }]}>Status Cues</Text>
            <View style={styles.legendRow}>
              <Text style={[styles.cue, { color: '#1E3A8A' }]}>↗</Text>
              <Text style={styles.legendText}>
                Approach Point (Blue Dashed) — outdoor approach only, not a verified entrance.
              </Text>
            </View>
            <View style={styles.legendRow}>
              <Text style={[styles.cue, { color: '#D97706' }]}>◎</Text>
              <Text style={styles.legendText}>
                Outer Waypoint (Amber Dashed) — Central Vista promenade (IIIM), not a door.
              </Text>
            </View>
            <View style={styles.legendRow}>
              <Text style={[styles.cue, { color: '#64748B' }]}>⊘</Text>
              <Text style={styles.legendText}>
                Blocked (Slate Dotted) — no traceable path yet; routing disabled.
              </Text>
            </View>
            <View style={styles.legendRow}>
              <Text style={[styles.cue, { color: '#B45309' }]}>⚠</Text>
              <Text style={styles.legendText}>
                Needs Review — ambiguous or unlinked venue; routing disabled.
              </Text>
            </View>
            <View style={styles.legendRow}>
              <Text style={[styles.cue, { color: '#2563EB' }]}>━</Text>
              <Text style={styles.legendText}>
                Verified OSM Footpath (Solid Blue) vs Unverified CAD Path (Dashed Slate).
              </Text>
            </View>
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
    marginBottom: 12,
  },
  title: { fontSize: 17, fontWeight: '700', color: '#0F172A' },
  closeText: { fontSize: 14, fontWeight: '700', color: '#1E3A8A' },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: '#475569', marginBottom: 8 },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  toggleLabel: { fontSize: 14, color: '#0F172A', flex: 1, marginRight: 8 },
  legendRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 },
  cue: { fontSize: 15, fontWeight: '800', width: 24 },
  legendText: { flex: 1, fontSize: 12, color: '#334155', lineHeight: 17 },
});
