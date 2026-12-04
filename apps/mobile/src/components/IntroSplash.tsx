import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Image,
  StyleSheet,
  Animated,
  Easing,
  TouchableOpacity,
  AccessibilityInfo,
} from 'react-native';

/* eslint-disable @typescript-eslint/no-require-imports */
const MARK_REF = require('../../assets/branding/campusnav-mark.png');
/* eslint-enable @typescript-eslint/no-require-imports */

// Pre-resolve and warm native bitmap cache at module evaluation
const resolvedMarkSource = Image.resolveAssetSource(MARK_REF);
if (resolvedMarkSource?.uri) {
  Image.prefetch(resolvedMarkSource.uri).catch(() => {});
}

interface IntroSplashProps {
  onFinish: () => void;
}

/**
 * CHARUSAT CampusNav — 5-Panel Authoritative Animation Match
 *
 * Synchronized with campusnav-logo-animation-reference.png:
 * - Panel 1 (0–450ms)   : Exact app icon (white squircle card + centered mark) appears at exact center.
 * - Panel 2 (350–850ms) : Guiding concentric radar circles and crosshairs expand around centered icon.
 * - Panel 3 (750–1200ms): Squircle card dissolves; mark translates into lockup anchor with horizontal speed trail to the left.
 * - Panel 4 (1000–1600ms): Flowing undulating navigation route ribbon sweeps to the right with luminous waypoint dots.
 * - Panel 5 (1350–1850ms): "Campus" (navy) and "av" (royal blue) slide in with motion trail blur to lock with the N-mark.
 * - Panel 6 (1850–2450ms): Final pristine lockup "CampusNav" holds with soft atmospheric ambient glow.
 * - Panel 7 (2450–2850ms): Master fade-out smoothly reveals the Home screen.
 */
export const IntroSplash: React.FC<IntroSplashProps> = ({ onFinish }) => {
  // PANEL 1: Centered App Icon Reveal
  const appIconScale = useRef(new Animated.Value(0.85)).current;
  const appIconOpacity = useRef(new Animated.Value(0)).current;

  // PANEL 2: Guiding Compass Radar Circles
  const radarScale = useRef(new Animated.Value(0.85)).current;
  const radarOpacity = useRef(new Animated.Value(0)).current;

  // PANEL 3: Squircle Dissolve, Mark Translation & Speed Trail
  const cardBgOpacity = useRef(new Animated.Value(1)).current;
  const markTranslateX = useRef(new Animated.Value(-48)).current;
  const speedTrailOpacity = useRef(new Animated.Value(0)).current;
  const speedTrailScaleX = useRef(new Animated.Value(0.2)).current;

  // PANEL 4: Undulating Navigation Route Ribbon & Waypoints
  const routeScaleX = useRef(new Animated.Value(0)).current;
  const routeOpacity = useRef(new Animated.Value(0)).current;
  const waypointOpacity = useRef(new Animated.Value(0)).current;

  // PANEL 5: Wordmark Reveal with Motion Blur Echoes
  const campusTextX = useRef(new Animated.Value(-36)).current;
  const campusTextOpacity = useRef(new Animated.Value(0)).current;
  const campusBlurOpacity = useRef(new Animated.Value(0)).current;

  const avTextX = useRef(new Animated.Value(28)).current;
  const avTextOpacity = useRef(new Animated.Value(0)).current;

  // PANEL 6: Final Atmospheric Ambient Glow
  const glowScale = useRef(new Animated.Value(1.0)).current;
  const glowOpacity = useRef(new Animated.Value(0)).current;

  // MASTER: Full Screen Fade Out
  const containerOpacity = useRef(new Animated.Value(1)).current;

  const [isDone, setIsDone] = useState(false);
  const hasAnimationStarted = useRef(false);
  const activeRef = useRef(true);
  const masterSequenceRef = useRef<Animated.CompositeAnimation | null>(null);

  // Initialize the Master 5-Panel Animation Sequence
  masterSequenceRef.current = useRef(
    Animated.sequence([
      // Panel 1: App Icon Appears Centered (0–450ms)
      Animated.parallel([
        Animated.timing(appIconOpacity, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(appIconScale, {
          toValue: 1,
          duration: 450,
          easing: Easing.out(Easing.back(1.12)),
          useNativeDriver: true,
        }),
      ]),

      // Panel 2: Guiding Circles & Concentric Radar Expand (350–850ms)
      Animated.parallel([
        Animated.timing(radarOpacity, {
          toValue: 0.75,
          duration: 350,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(radarScale, {
          toValue: 1.15,
          duration: 450,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]),

      // Panel 3: Transformation, Squircle Dissolve & Speed Trail to Left (750–1200ms)
      Animated.parallel([
        Animated.timing(cardBgOpacity, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(radarOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(speedTrailOpacity, {
          toValue: 0.6,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(speedTrailScaleX, {
          toValue: 1.0,
          duration: 350,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(markTranslateX, {
          toValue: 0,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),

      // Panel 4: Flowing Route Ribbon Extends to Right & Waypoints Light Up (1000–1600ms)
      Animated.parallel([
        Animated.timing(speedTrailOpacity, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(routeOpacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(routeScaleX, {
          toValue: 1,
          duration: 480,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.delay(180),
          Animated.timing(waypointOpacity, {
            toValue: 1,
            duration: 250,
            useNativeDriver: true,
          }),
        ]),
      ]),

      // Panel 5: Wordmark Builds in with Motion Trail, Docking with N-Mark (1350–1850ms)
      Animated.parallel([
        // Route ribbon smoothly dissolves into text baseline
        Animated.timing(routeOpacity, {
          toValue: 0,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.timing(waypointOpacity, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        // "Campus" slide & motion blur
        Animated.timing(campusTextOpacity, {
          toValue: 1,
          duration: 400,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(campusTextX, {
          toValue: 0,
          duration: 400,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.timing(campusBlurOpacity, {
            toValue: 0.35,
            duration: 180,
            useNativeDriver: true,
          }),
          Animated.timing(campusBlurOpacity, {
            toValue: 0,
            duration: 220,
            useNativeDriver: true,
          }),
        ]),
        // "av" slide
        Animated.timing(avTextOpacity, {
          toValue: 1,
          duration: 400,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(avTextX, {
          toValue: 0,
          duration: 400,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),

      // Panel 6: Hold Pristine Lockup & Atmospheric Ambient Glow (1850–2450ms)
      Animated.parallel([
        Animated.sequence([
          Animated.timing(glowOpacity, {
            toValue: 0.35,
            duration: 350,
            useNativeDriver: true,
          }),
          Animated.timing(glowOpacity, {
            toValue: 0.1,
            duration: 280,
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(glowScale, {
          toValue: 1.4,
          duration: 630,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.delay(650),
      ]),

      // Panel 7: Master Fade Out into Application Shell (2450–2850ms)
      Animated.timing(containerOpacity, {
        toValue: 0,
        duration: 400,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]),
  ).current;

  // Function to start the animation sequence once the image asset is fully ready
  const startChoreography = useCallback(() => {
    if (hasAnimationStarted.current) return;
    hasAnimationStarted.current = true;

    if (masterSequenceRef.current) {
      masterSequenceRef.current.start(({ finished }) => {
        if (finished && activeRef.current) {
          setIsDone(true);
          onFinish();
        }
      });
    }
  }, [onFinish]);

  const handleImageLoad = useCallback(() => {
    startChoreography();
  }, [startChoreography]);

  useEffect(() => {
    activeRef.current = true;

    // Fast pre-warm check: if image is cached, trigger sequence within 20ms
    const timer = setTimeout(() => {
      if (!hasAnimationStarted.current && activeRef.current) {
        startChoreography();
      }
    }, 25);

    // Check reduced motion accessibility
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduceMotion) => {
        if (!activeRef.current) return;
        if (reduceMotion === true) {
          if (masterSequenceRef.current) {
            masterSequenceRef.current.stop();
          }
          campusTextOpacity.setValue(1);
          campusTextX.setValue(0);
          avTextOpacity.setValue(1);
          avTextX.setValue(0);
          markTranslateX.setValue(0);
          cardBgOpacity.setValue(0);
          radarOpacity.setValue(0);
          routeOpacity.setValue(0);
          speedTrailOpacity.setValue(0);

          setTimeout(() => {
            if (!activeRef.current) return;
            Animated.timing(containerOpacity, {
              toValue: 0,
              duration: 350,
              useNativeDriver: true,
            }).start(() => {
              if (activeRef.current) {
                setIsDone(true);
                onFinish();
              }
            });
          }, 800);
        }
      })
      .catch(() => {
        // Fallback: standard sequence continues
      });

    return () => {
      activeRef.current = false;
      clearTimeout(timer);
      if (masterSequenceRef.current) {
        masterSequenceRef.current.stop();
      }
    };
  }, [
    campusTextOpacity,
    campusTextX,
    avTextOpacity,
    avTextX,
    markTranslateX,
    cardBgOpacity,
    radarOpacity,
    routeOpacity,
    speedTrailOpacity,
    containerOpacity,
    startChoreography,
    onFinish,
  ]);

  if (isDone) return null;

  return (
    <Animated.View
      style={[
        styles.fullScreenOverlay,
        {
          opacity: containerOpacity,
        },
      ]}
      testID="intro-splash-screen"
    >
      <TouchableOpacity
        style={styles.touchContainer}
        activeOpacity={1}
        onPress={() => {
          if (masterSequenceRef.current) {
            masterSequenceRef.current.stop();
          }
          setIsDone(true);
          onFinish();
        }}
        accessibilityLabel="Skip intro animation"
        accessibilityRole="button"
      >
        <View style={styles.animationStage}>
          {/* PANEL 2: Guiding Concentric Radar Circles & Cardinal Axis Dots */}
          <Animated.View
            style={[
              styles.radarContainer,
              {
                opacity: radarOpacity,
                transform: [{ scale: radarScale }],
              },
            ]}
          >
            <View style={[styles.radarCircle, styles.radarOuterCircle]} />
            <View style={[styles.radarCircle, styles.radarInnerCircle]} />
            <View style={styles.crosshairH} />
            <View style={styles.crosshairV} />
            <View style={[styles.axisDot, { top: -3, left: '50%', marginLeft: -3 }]} />
            <View style={[styles.axisDot, { bottom: -3, left: '50%', marginLeft: -3 }]} />
            <View style={[styles.axisDot, { left: -3, top: '50%', marginTop: -3 }]} />
            <View style={[styles.axisDot, { right: -3, top: '50%', marginTop: -3 }]} />
          </Animated.View>

          {/* PANEL 3: Speed Trail Streaks to the Left */}
          <Animated.View
            style={[
              styles.speedTrailContainer,
              {
                opacity: speedTrailOpacity,
                transform: [{ scaleX: speedTrailScaleX }],
              },
            ]}
          >
            <View style={[styles.speedTrailStreak, styles.speedStreakTop]} />
            <View style={[styles.speedTrailStreak, styles.speedStreakMid]} />
            <View style={[styles.speedTrailStreak, styles.speedStreakBot]} />
          </Animated.View>

          {/* PANEL 4: Flowing Undulating Navigation Route Ribbon with Waypoints */}
          <Animated.View
            style={[
              styles.routeLineRibbon,
              {
                opacity: routeOpacity,
                transform: [{ scaleX: routeScaleX }],
              },
            ]}
          >
            <View style={styles.routeTrack}>
              {/* Outer soft glowing aura */}
              <View style={[styles.routeWaveGlow]} />
              {/* Undulating curve segments */}
              <View style={[styles.routeWaveSegment, styles.routeSegmentPrimary]} />
              <View style={[styles.routeWaveSegment, styles.routeSegmentCyan]} />
              <View style={[styles.routeWaveSegment, styles.routeSegmentSky]} />

              {/* Luminous Waypoint Node Dots */}
              <Animated.View
                style={[styles.waypointNode, { left: 45, top: 4, opacity: waypointOpacity }]}
              />
              <Animated.View
                style={[styles.waypointNode, { left: 95, top: 16, opacity: waypointOpacity }]}
              />
              <Animated.View
                style={[styles.waypointNode, { left: 145, top: 8, opacity: waypointOpacity }]}
              />
            </View>
          </Animated.View>

          {/* PANEL 6: Atmospheric Ambient Halo Glow */}
          <Animated.View
            style={[
              styles.ambientGlow,
              {
                opacity: glowOpacity,
                transform: [{ scale: glowScale }],
              },
            ]}
          />

          {/* UNIFIED CENTERED LOGO ROW */}
          <View style={styles.unifiedLogoRow}>
            {/* "Campus" (Navy) + Motion Blur Ghost Layers */}
            <View style={styles.campusContainer}>
              {/* Motion Blur Trail Echo 1 */}
              <Animated.Text
                style={[
                  styles.campusText,
                  styles.campusBlurEcho,
                  {
                    opacity: campusBlurOpacity,
                    transform: [{ translateX: -14 }],
                  },
                ]}
              >
                Campus
              </Animated.Text>
              {/* Motion Blur Trail Echo 2 */}
              <Animated.Text
                style={[
                  styles.campusText,
                  styles.campusBlurEcho,
                  {
                    opacity: campusBlurOpacity,
                    transform: [{ translateX: -7 }],
                  },
                ]}
              >
                Campus
              </Animated.Text>
              {/* Primary Solid "Campus" */}
              <Animated.Text
                style={[
                  styles.campusText,
                  {
                    opacity: campusTextOpacity,
                    transform: [{ translateX: campusTextX }],
                  },
                ]}
              >
                Campus
              </Animated.Text>
            </View>

            {/* THE ONE AUTHORITATIVE MARK CONTAINER */}
            <Animated.View
              style={[
                styles.singleMarkContainer,
                {
                  opacity: appIconOpacity,
                  transform: [{ scale: appIconScale }, { translateX: markTranslateX }],
                },
              ]}
            >
              {/* White Squircle Background Card (Dissolves in Panel 3) */}
              <Animated.View
                style={[
                  styles.squircleWrapperCard,
                  {
                    opacity: cardBgOpacity,
                  },
                ]}
              />

              {/* The Single Immutable Mark Asset (fadeDuration=0 for zero latency display) */}
              <Image
                source={MARK_REF}
                style={styles.markImage}
                resizeMode="contain"
                fadeDuration={0}
                onLoad={handleImageLoad}
                onLoadEnd={handleImageLoad}
              />
            </Animated.View>

            {/* "av" (Royal Blue) */}
            <Animated.Text
              style={[
                styles.navText,
                {
                  opacity: avTextOpacity,
                  transform: [{ translateX: avTextX }],
                },
              ]}
            >
              av
            </Animated.Text>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  fullScreenOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    zIndex: 99999,
    elevation: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  touchContainer: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  animationStage: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 280,
    position: 'relative',
  },
  radarContainer: {
    position: 'absolute',
    width: 220,
    height: 220,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radarCircle: {
    position: 'absolute',
    borderRadius: 999,
    borderColor: '#38BDF8',
    borderWidth: 1.0,
  },
  radarOuterCircle: {
    width: 220,
    height: 220,
    opacity: 0.35,
  },
  radarInnerCircle: {
    width: 145,
    height: 145,
    opacity: 0.5,
  },
  crosshairH: {
    position: 'absolute',
    width: 250,
    height: 1,
    backgroundColor: '#38BDF8',
    opacity: 0.35,
  },
  crosshairV: {
    position: 'absolute',
    height: 250,
    width: 1,
    backgroundColor: '#38BDF8',
    opacity: 0.35,
  },
  axisDot: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#0284C7',
  },
  speedTrailContainer: {
    position: 'absolute',
    left: '50%',
    marginLeft: -150,
    width: 110,
    height: 48,
    justifyContent: 'space-around',
    zIndex: 4,
  },
  speedTrailStreak: {
    height: 3,
    borderRadius: 2,
    backgroundColor: '#38BDF8',
  },
  speedStreakTop: {
    width: 95,
    opacity: 0.45,
  },
  speedStreakMid: {
    width: 110,
    opacity: 0.7,
  },
  speedStreakBot: {
    width: 75,
    opacity: 0.35,
  },
  routeLineRibbon: {
    position: 'absolute',
    left: '50%',
    marginLeft: 20,
    width: 160,
    height: 40,
    zIndex: 5,
  },
  routeTrack: {
    position: 'relative',
    width: '100%',
    height: '100%',
    justifyContent: 'center',
  },
  routeWaveGlow: {
    position: 'absolute',
    top: 6,
    left: 0,
    width: '100%',
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(56, 189, 248, 0.20)',
  },
  routeWaveSegment: {
    position: 'absolute',
    height: 4,
    borderRadius: 2,
    width: '100%',
  },
  routeSegmentPrimary: {
    top: 10,
    backgroundColor: '#00A3FF',
    opacity: 0.95,
  },
  routeSegmentCyan: {
    top: 16,
    backgroundColor: '#38BDF8',
    opacity: 0.7,
  },
  routeSegmentSky: {
    top: 22,
    backgroundColor: '#0066FF',
    opacity: 0.45,
  },
  waypointNode: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#00C853',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    shadowColor: '#00C853',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.6,
    shadowRadius: 2,
    elevation: 3,
  },
  ambientGlow: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(56, 189, 248, 0.25)',
  },
  unifiedLogoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 15,
  },
  campusContainer: {
    position: 'relative',
    justifyContent: 'center',
  },
  campusBlurEcho: {
    position: 'absolute',
    color: '#38BDF8',
  },
  singleMarkContainer: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: -2,
    marginTop: -3,
    position: 'relative',
  },
  squircleWrapperCard: {
    position: 'absolute',
    width: 76,
    height: 76,
    top: -14,
    left: -14,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
    zIndex: 1,
  },
  markImage: {
    width: 48,
    height: 48,
    zIndex: 2,
  },
  campusText: {
    fontSize: 38,
    lineHeight: 44,
    fontWeight: '900',
    color: '#0B192C',
    letterSpacing: -0.8,
  },
  navText: {
    fontSize: 38,
    lineHeight: 44,
    fontWeight: '900',
    color: '#0066FF',
    letterSpacing: -0.8,
  },
});
