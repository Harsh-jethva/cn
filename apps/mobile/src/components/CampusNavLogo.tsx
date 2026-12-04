import React from 'react';
import { View, Text, Image, StyleSheet, ViewStyle } from 'react-native';

export interface CampusNavLogoProps {
  size?: number;
  variant?: 'mark' | 'full' | 'appIcon' | 'lockup';
  inverted?: boolean;
  style?: ViewStyle;
}

/* eslint-disable @typescript-eslint/no-require-imports */
const APP_ICON_REF = require('../../assets/branding/campusnav-logo-reference.png');
const MARK_REF = require('../../assets/branding/campusnav-mark.png');
/* eslint-enable @typescript-eslint/no-require-imports */

/**
 * CHARUSAT CampusNav — Authoritative Brand Logo Component
 *
 * Direct implementation of the approved reference design:
 * - White squircle app icon tile
 * - Blue navigation N-mark
 * - Single emerald green location pin
 * - Navy "Campus" + Blue "av" typography lockup
 */
export const CampusNavLogo: React.FC<CampusNavLogoProps> = ({
  size = 40,
  variant = 'full',
  inverted = false,
  style,
}) => {
  const navyTextColor = inverted ? '#FFFFFF' : '#0B192C';
  const blueTextColor = inverted ? '#38BDF8' : '#0066FF';

  // 1. Variant: App Icon (White rounded squircle card with centered mark)
  if (variant === 'appIcon') {
    return (
      <View style={[styles.appIconContainer, style]} testID="campusnav-app-icon">
        <Image
          source={APP_ICON_REF}
          style={{
            width: size,
            height: size,
          }}
          resizeMode="contain"
          fadeDuration={0}
          accessibilityLabel="CampusNav App Icon"
        />
      </View>
    );
  }

  // 2. Variant: Mark Only (Transparent standalone N-mark + green pin)
  if (variant === 'mark') {
    return (
      <View style={[styles.markWrapper, style]} testID="campusnav-mark">
        <Image
          source={MARK_REF}
          style={{
            width: size,
            height: size,
          }}
          resizeMode="contain"
          fadeDuration={0}
          accessibilityLabel="CampusNav Mark"
        />
      </View>
    );
  }

  // 3. Variant: Full Wordmark / Lockup (Campus + Stylized N/Pin + av)
  const fontSize = size * 0.76;
  const markSize = size * 0.95;

  return (
    <View style={[styles.fullLockup, style]} testID="campusnav-full-logo">
      <Text
        style={[
          styles.campusText,
          {
            color: navyTextColor,
            fontSize: fontSize,
            lineHeight: fontSize * 1.15,
          },
        ]}
      >
        Campus
      </Text>

      {/* Embedded Authoritative Mark */}
      <View style={[styles.embeddedMarkWrapper, { width: markSize, height: markSize }]}>
        <Image
          source={MARK_REF}
          style={{
            width: markSize,
            height: markSize,
          }}
          resizeMode="contain"
          fadeDuration={0}
        />
      </View>

      <Text
        style={[
          styles.navText,
          {
            color: blueTextColor,
            fontSize: fontSize,
            lineHeight: fontSize * 1.15,
          },
        ]}
      >
        av
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  appIconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  markWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullLockup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  embeddedMarkWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  campusText: {
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  navText: {
    fontWeight: '900',
    letterSpacing: -0.6,
  },
});
