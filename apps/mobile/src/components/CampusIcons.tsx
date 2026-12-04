import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';

export type BottomNavTabName = 'home' | 'map' | 'events' | 'saved' | 'profile';

export interface CampusIconProps {
  size?: number;
  color?: string;
  focused?: boolean;
  style?: ViewStyle;
}

export interface CampusNavBottomNavIconProps extends CampusIconProps {
  name: BottomNavTabName;
}

// CampusNav Design System Palette
const BRAND_PRIMARY = '#1E3A8A'; // Deep Academic Navy (Active)
const BRAND_MUTED = '#64748B'; // Slate Neutral Charcoal (Inactive)
const DEFAULT_STROKE = 2.5; // Approved visual stroke weight: 2.3–2.7dp
const DEFAULT_VIEWPORT = 26; // Normalized 26x26 icon viewport

/**
 * CHARUSAT CampusNav — Custom Bottom Navigation Icon Family
 *
 * Purpose-built, deterministic outline vector icon system:
 * - 100% outline, 0% fill
 * - Shared 2.5dp stroke weight across all 5 icons
 * - Shared rounded caps and joins
 * - Shared 26x26 optical viewport
 * - Identical baseline alignment
 * - Same visual density and footprint (~21–22.6dp)
 * - Identical geometry between active and inactive states (stroke color only)
 */

/**
 * 1. HOME TAB ICON
 * Clean house outline: gable roof eaves + house body + integrated arched door.
 */
export const CampusHomeIcon: React.FC<CampusIconProps> = ({
  size = DEFAULT_VIEWPORT,
  color = BRAND_MUTED,
  focused = false,
  style,
}) => {
  const activeColor = focused ? BRAND_PRIMARY : color;
  const strokeW = DEFAULT_STROKE;
  const scale = size / DEFAULT_VIEWPORT;

  // Visual metrics normalized to 26x26 viewport
  const roofSquare = 15.5 * scale;
  const bodyWidth = 18.5 * scale;
  const bodyHeight = 11.5 * scale;
  const doorWidth = 7.5 * scale;
  const doorHeight = 7.0 * scale;

  return (
    <View style={[styles.viewport, { width: size, height: size }, style]}>
      {/* Pitched Roof (rotated square top corner forms symmetric gable eaves) */}
      <View
        style={[
          styles.homeRoof,
          {
            width: roofSquare,
            height: roofSquare,
            borderTopWidth: strokeW,
            borderLeftWidth: strokeW,
            borderColor: activeColor,
            borderTopLeftRadius: 3.5 * scale,
            top: 2.5 * scale,
          },
        ]}
      />

      {/* House Body (hollow walls & floor) */}
      <View
        style={[
          styles.homeBody,
          {
            width: bodyWidth,
            height: bodyHeight,
            borderLeftWidth: strokeW,
            borderRightWidth: strokeW,
            borderBottomWidth: strokeW,
            borderColor: activeColor,
            borderBottomLeftRadius: 3.0 * scale,
            borderBottomRightRadius: 3.0 * scale,
            bottom: 2.0 * scale,
          },
        ]}
      >
        {/* Integrated Centered Door */}
        <View
          style={[
            styles.homeDoor,
            {
              width: doorWidth,
              height: doorHeight,
              borderTopWidth: strokeW,
              borderLeftWidth: strokeW,
              borderRightWidth: strokeW,
              borderColor: activeColor,
              borderTopLeftRadius: 2.5 * scale,
              borderTopRightRadius: 2.5 * scale,
              bottom: 0,
            },
          ]}
        />
      </View>
    </View>
  );
};

/**
 * 2. MAP TAB ICON
 * Clean location-pin outline: substantial teardrop bulb + central hollow waypoint aperture.
 */
export const CampusMapIcon: React.FC<CampusIconProps> = ({
  size = DEFAULT_VIEWPORT,
  color = BRAND_MUTED,
  focused = false,
  style,
}) => {
  const activeColor = focused ? BRAND_PRIMARY : color;
  const strokeW = DEFAULT_STROKE;
  const scale = size / DEFAULT_VIEWPORT;

  // Outer pin: 16x16 rotated 45° yields 22.6dp diagonal footprint
  const pinSquare = 16.0 * scale;
  const pinRadius = pinSquare / 2;
  const apertureSize = 7.5 * scale;

  return (
    <View style={[styles.viewport, { width: size, height: size }, style]}>
      {/* Pin Body (top 3 corners circular, bottom-right forms rounded pointer) */}
      <View
        style={[
          styles.mapPin,
          {
            width: pinSquare,
            height: pinSquare,
            borderTopLeftRadius: pinRadius,
            borderTopRightRadius: pinRadius,
            borderBottomLeftRadius: pinRadius,
            borderBottomRightRadius: 2.5 * scale,
            borderWidth: strokeW,
            borderColor: activeColor,
            top: 1.5 * scale,
          },
        ]}
      />

      {/* Centered Waypoint Aperture (hollow circle) */}
      <View
        style={[
          styles.mapAperture,
          {
            width: apertureSize,
            height: apertureSize,
            borderRadius: apertureSize / 2,
            borderWidth: strokeW,
            borderColor: activeColor,
            top: 5.75 * scale,
          },
        ]}
      />
    </View>
  );
};

/**
 * 3. EVENTS TAB ICON
 * Clean calendar outline: outer frame + two top binding tabs + header divider + minimal date marks.
 */
export const CampusEventsIcon: React.FC<CampusIconProps> = ({
  size = DEFAULT_VIEWPORT,
  color = BRAND_MUTED,
  focused = false,
  style,
}) => {
  const activeColor = focused ? BRAND_PRIMARY : color;
  const strokeW = DEFAULT_STROKE;
  const scale = size / DEFAULT_VIEWPORT;

  const calWidth = 21.0 * scale;
  const calHeight = 18.5 * scale;
  const tabHeight = 5.5 * scale;
  const dotSize = 2.8 * scale;

  return (
    <View style={[styles.viewport, { width: size, height: size }, style]}>
      {/* Left Top Binding Tab */}
      <View
        style={[
          styles.eventTab,
          {
            width: strokeW,
            height: tabHeight,
            backgroundColor: activeColor,
            borderRadius: strokeW / 2,
            left: 5.5 * scale,
            top: 2.0 * scale,
          },
        ]}
      />

      {/* Right Top Binding Tab */}
      <View
        style={[
          styles.eventTab,
          {
            width: strokeW,
            height: tabHeight,
            backgroundColor: activeColor,
            borderRadius: strokeW / 2,
            right: 5.5 * scale,
            top: 2.0 * scale,
          },
        ]}
      />

      {/* Calendar Outer Frame */}
      <View
        style={[
          styles.eventFrame,
          {
            width: calWidth,
            height: calHeight,
            borderWidth: strokeW,
            borderColor: activeColor,
            borderRadius: 3.5 * scale,
            bottom: 2.0 * scale,
          },
        ]}
      >
        {/* Header Divider Line */}
        <View
          style={[
            styles.eventDivider,
            {
              height: strokeW,
              backgroundColor: activeColor,
              top: 5.0 * scale,
            },
          ]}
        />

        {/* Minimal Balanced Internal Event Marks */}
        <View
          style={[
            styles.eventDotsContainer,
            {
              top: 9.5 * scale,
            },
          ]}
        >
          <View
            style={[
              styles.eventDot,
              {
                width: dotSize,
                height: dotSize,
                borderRadius: dotSize / 2,
                backgroundColor: activeColor,
              },
            ]}
          />
          <View
            style={[
              styles.eventDot,
              {
                width: dotSize,
                height: dotSize,
                borderRadius: dotSize / 2,
                backgroundColor: activeColor,
              },
            ]}
          />
        </View>
      </View>
    </View>
  );
};

/**
 * 4. SAVED TAB ICON
 * Clean bookmark outline: ribbon body + symmetric bottom V-notch.
 */
export const CampusSavedIcon: React.FC<CampusIconProps> = ({
  size = DEFAULT_VIEWPORT,
  color = BRAND_MUTED,
  focused = false,
  style,
}) => {
  const activeColor = focused ? BRAND_PRIMARY : color;
  const strokeW = DEFAULT_STROKE;
  const scale = size / DEFAULT_VIEWPORT;

  const ribbonWidth = 19.0 * scale;
  const ribbonHeight = 22.0 * scale;
  // Rotated diamond for bottom notch: 13.5 * sqrt(2) ≈ 19.1
  const notchSquare = 13.5 * scale;

  return (
    <View style={[styles.viewport, { width: size, height: size }, style]}>
      {/* Outer Ribbon Body (top + side walls) */}
      <View
        style={[
          styles.savedBody,
          {
            width: ribbonWidth,
            height: ribbonHeight,
            borderTopWidth: strokeW,
            borderLeftWidth: strokeW,
            borderRightWidth: strokeW,
            borderBottomWidth: 0,
            borderColor: activeColor,
            borderTopLeftRadius: 3.5 * scale,
            borderTopRightRadius: 3.5 * scale,
            top: 2.0 * scale,
          },
        ]}
      >
        {/* Symmetric Bottom V-Notch (rotated square upper borders) */}
        <View
          style={[
            styles.savedNotch,
            {
              width: notchSquare,
              height: notchSquare,
              borderTopWidth: strokeW,
              borderLeftWidth: strokeW,
              borderRightWidth: 0,
              borderBottomWidth: 0,
              borderColor: activeColor,
              borderTopLeftRadius: 2.5 * scale,
              bottom: -4.3 * scale,
              left: (ribbonWidth - notchSquare) / 2 - strokeW,
            },
          ]}
        />
      </View>
    </View>
  );
};

/**
 * 5. PROFILE TAB ICON
 * Clean user outline: circular head + rounded shoulders arch.
 */
export const CampusProfileIcon: React.FC<CampusIconProps> = ({
  size = DEFAULT_VIEWPORT,
  color = BRAND_MUTED,
  focused = false,
  style,
}) => {
  const activeColor = focused ? BRAND_PRIMARY : color;
  const strokeW = DEFAULT_STROKE;
  const scale = size / DEFAULT_VIEWPORT;

  const headSize = 11.5 * scale;
  const shoulderWidth = 21.0 * scale;
  const shoulderHeight = 9.5 * scale;

  return (
    <View style={[styles.viewport, { width: size, height: size }, style]}>
      {/* Circular Head Outline */}
      <View
        style={[
          styles.profileHead,
          {
            width: headSize,
            height: headSize,
            borderRadius: headSize / 2,
            borderWidth: strokeW,
            borderColor: activeColor,
            top: 2.0 * scale,
          },
        ]}
      />

      {/* Rounded Shoulders / Body Arch */}
      <View
        style={[
          styles.profileShoulders,
          {
            width: shoulderWidth,
            height: shoulderHeight,
            borderTopWidth: strokeW,
            borderLeftWidth: strokeW,
            borderRightWidth: strokeW,
            borderBottomWidth: 0,
            borderColor: activeColor,
            borderTopLeftRadius: 8.5 * scale,
            borderTopRightRadius: 8.5 * scale,
            bottom: 2.0 * scale,
          },
        ]}
      />
    </View>
  );
};

/**
 * Unified CampusNavBottomNavIcon component
 * Direct accessor for the 5-icon bottom navigation family.
 */
export const CampusNavBottomNavIcon: React.FC<CampusNavBottomNavIconProps> = ({
  name,
  focused = false,
  color = BRAND_MUTED,
  size = DEFAULT_VIEWPORT,
  style,
}) => {
  switch (name) {
    case 'home':
      return <CampusHomeIcon size={size} color={color} focused={focused} style={style} />;
    case 'map':
      return <CampusMapIcon size={size} color={color} focused={focused} style={style} />;
    case 'events':
      return <CampusEventsIcon size={size} color={color} focused={focused} style={style} />;
    case 'saved':
      return <CampusSavedIcon size={size} color={color} focused={focused} style={style} />;
    case 'profile':
      return <CampusProfileIcon size={size} color={color} focused={focused} style={style} />;
  }
};

/**
 * 6. SEARCH UTILITY ICON (Preserved for in-app search bars)
 */
export const CampusSearchIcon: React.FC<CampusIconProps> = ({
  size = 20,
  color = BRAND_MUTED,
  focused = false,
  style,
}) => {
  const activeColor = focused ? BRAND_PRIMARY : color;
  const strokeW = DEFAULT_STROKE;

  return (
    <View style={[styles.viewport, { width: size, height: size }, style]}>
      <View
        style={[
          styles.searchLens,
          {
            width: Math.round(size * 0.58),
            height: Math.round(size * 0.58),
            borderRadius: Math.round((size * 0.58) / 2),
            borderWidth: strokeW,
            borderColor: activeColor,
            top: Math.round(size * 0.08),
            left: Math.round(size * 0.08),
          },
        ]}
      />
      <View
        style={[
          styles.searchHandle,
          {
            width: Math.round(size * 0.38),
            height: strokeW,
            backgroundColor: activeColor,
            bottom: Math.round(size * 0.16),
            right: Math.round(size * 0.06),
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  viewport: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    backgroundColor: 'transparent',
  },
  // Home
  homeRoof: {
    position: 'absolute',
    transform: [{ rotate: '45deg' }],
    backgroundColor: 'transparent',
  },
  homeBody: {
    position: 'absolute',
    justifyContent: 'flex-end',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  homeDoor: {
    position: 'absolute',
    backgroundColor: 'transparent',
  },
  // Map
  mapPin: {
    position: 'absolute',
    transform: [{ rotate: '45deg' }],
    backgroundColor: 'transparent',
  },
  mapAperture: {
    position: 'absolute',
    backgroundColor: 'transparent',
  },
  // Events
  eventTab: {
    position: 'absolute',
    zIndex: 2,
  },
  eventFrame: {
    position: 'absolute',
    backgroundColor: 'transparent',
    overflow: 'hidden',
  },
  eventDivider: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  eventDotsContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  eventDot: {
    backgroundColor: 'transparent',
  },
  // Saved
  savedBody: {
    position: 'absolute',
    backgroundColor: 'transparent',
    overflow: 'hidden',
  },
  savedNotch: {
    position: 'absolute',
    transform: [{ rotate: '45deg' }],
    backgroundColor: 'transparent',
  },
  // Profile
  profileHead: {
    position: 'absolute',
    backgroundColor: 'transparent',
  },
  profileShoulders: {
    position: 'absolute',
    backgroundColor: 'transparent',
  },
  // Search
  searchLens: {
    position: 'absolute',
    backgroundColor: 'transparent',
  },
  searchHandle: {
    position: 'absolute',
    transform: [{ rotate: '45deg' }],
    borderRadius: 1,
  },
});
