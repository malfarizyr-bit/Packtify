import React, { Component, ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../theme/ThemeProvider';
import LogoIconSvg, { LOGO_HEIGHT, LOGO_WIDTH } from './LogoIconSvg';

const EASE_OUT_CUBIC = Easing.out(Easing.cubic);
const EASE_IN_OUT_CUBIC = Easing.inOut(Easing.cubic);

let fallbackSplashSource: number | null = null;
try {
  fallbackSplashSource = require('../assets/splash-icon.png');
} catch {
  fallbackSplashSource = null;
}

class SvgErrorBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

interface AnimatedSplashProps {
  isReady: boolean;
  onReadyToHideNativeSplash: () => void;
  onFinish: () => void;
}

/**
 * Cold-start animated splash overlay for Packitfy (max 2.4s).
 * Final frame is LogoIconSvg itself (no PNG crossfade), matching native splash size/position.
 */
export default function AnimatedSplash({
  isReady,
  onReadyToHideNativeSplash,
  onFinish,
}: AnimatedSplashProps) {
  const { colors } = useTheme();
  const navyColor = colors.textPrimary;
  const amberColor = colors.accent;
  const bgColor = colors.background;

  const reanimatedReduceMotion = useReducedMotion();
  const [a11yReduceMotion, setA11yReduceMotion] = useState<boolean | null>(null);
  const [svgFailed, setSvgFailed] = useState(false);
  const [layoutDone, setLayoutDone] = useState(false);

  const hasStartedRef = useRef(false);
  const hasFadedOutRef = useRef(false);
  const [sequenceDone, setSequenceDone] = useState(false);

  const containerOpacity = useSharedValue(1);
  const suitcaseProgress = useSharedValue(0);
  const checkmarkProgress = useSharedValue(0);
  const orbitProgress = useSharedValue(0);

  const packitOpacity = useSharedValue(0);
  const packitTranslateY = useSharedValue(6);
  const fyOpacity = useSharedValue(0);
  const fyTranslateY = useSharedValue(6);

  const fallbackOpacity = useSharedValue(0);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setA11yReduceMotion(enabled);
      })
      .catch(() => {
        if (mounted) setA11yReduceMotion(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleLayout = useCallback(() => {
    if (!layoutDone) {
      setLayoutDone(true);
    }
  }, [layoutDone]);

  useEffect(() => {
    if (!isReady || !layoutDone || a11yReduceMotion === null || hasStartedRef.current) {
      return;
    }

    hasStartedRef.current = true;
    onReadyToHideNativeSplash();

    const reduceMotion = reanimatedReduceMotion || a11yReduceMotion;

    if (reduceMotion) {
      suitcaseProgress.value = 1;
      checkmarkProgress.value = 1;
      orbitProgress.value = 1;
      packitOpacity.value = 1;
      packitTranslateY.value = 0;
      fyOpacity.value = 1;
      fyTranslateY.value = 0;
      fallbackOpacity.value = 1;

      const timer = setTimeout(() => {
        setSequenceDone(true);
      }, 800);
      return () => clearTimeout(timer);
    }

    if (svgFailed) {
      fallbackOpacity.value = withTiming(1, {
        duration: 450,
        easing: EASE_OUT_CUBIC,
      });

      const timer = setTimeout(() => {
        setSequenceDone(true);
      }, 1200);
      return () => clearTimeout(timer);
    }

    // 1. 0–600ms: suitcase rises 40px -> 0 with fast fade-in
    suitcaseProgress.value = withTiming(1, {
      duration: 600,
      easing: EASE_OUT_CUBIC,
    });

    // 2. 500–900ms: white checkmark draws end-to-end
    checkmarkProgress.value = withDelay(
      500,
      withTiming(1, {
        duration: 400,
        easing: EASE_OUT_CUBIC,
      })
    );

    // 3. 800–1700ms: plane flies along ringBack -> ringFront, ring reveals behind it, stops at top-right
    orbitProgress.value = withDelay(
      800,
      withTiming(1, {
        duration: 900,
        easing: EASE_IN_OUT_CUBIC,
      })
    );

    // 4. 1500–2000ms: "Packit" (1500–1900ms) then "fy" (1600–2000ms), stacked single-string Text
    packitOpacity.value = withDelay(
      1500,
      withTiming(1, {
        duration: 400,
        easing: EASE_OUT_CUBIC,
      })
    );
    packitTranslateY.value = withDelay(
      1500,
      withTiming(0, {
        duration: 400,
        easing: EASE_OUT_CUBIC,
      })
    );

    fyOpacity.value = withDelay(
      1600,
      withTiming(1, {
        duration: 400,
        easing: EASE_OUT_CUBIC,
      })
    );
    fyTranslateY.value = withDelay(
      1600,
      withTiming(0, {
        duration: 400,
        easing: EASE_OUT_CUBIC,
      })
    );

    // 5. 2000–2150ms: hold before 250ms fade-out (total 2400ms)
    const holdTimer = setTimeout(() => {
      setSequenceDone(true);
    }, 2150);

    return () => clearTimeout(holdTimer);
  }, [
    isReady,
    layoutDone,
    a11yReduceMotion,
    reanimatedReduceMotion,
    svgFailed,
    onReadyToHideNativeSplash,
    suitcaseProgress,
    checkmarkProgress,
    orbitProgress,
    packitOpacity,
    packitTranslateY,
    fyOpacity,
    fyTranslateY,
    fallbackOpacity,
  ]);

  useEffect(() => {
    if (!sequenceDone || !isReady || hasFadedOutRef.current) {
      return;
    }

    hasFadedOutRef.current = true;
    const reduceMotion = reanimatedReduceMotion || a11yReduceMotion;
    const fadeDuration = reduceMotion ? 200 : 250;

    containerOpacity.value = withTiming(
      0,
      {
        duration: fadeDuration,
        easing: EASE_OUT_CUBIC,
      },
      (finished) => {
        if (finished) {
          runOnJS(onFinish)();
        }
      }
    );
  }, [
    sequenceDone,
    isReady,
    reanimatedReduceMotion,
    a11yReduceMotion,
    containerOpacity,
    onFinish,
  ]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
  }));

  const packitStyle = useAnimatedStyle(() => ({
    opacity: packitOpacity.value,
    transform: [{ translateY: packitTranslateY.value }],
  }));

  const fyStyle = useAnimatedStyle(() => ({
    opacity: fyOpacity.value,
    transform: [{ translateY: fyTranslateY.value }],
  }));

  const fallbackStyle = useAnimatedStyle(() => ({
    opacity: fallbackOpacity.value,
  }));

  return (
    <Animated.View
      style={[styles.overlay, { backgroundColor: bgColor }, containerStyle]}
      onLayout={handleLayout}
      pointerEvents="auto"
      accessibilityLabel="Packitfy"
    >
      <View style={styles.centerStage}>
        {!svgFailed ? (
          <>
            <SvgErrorBoundary onError={() => setSvgFailed(true)}>
              <LogoIconSvg
                width={LOGO_WIDTH}
                suitcaseProgress={suitcaseProgress}
                checkmarkProgress={checkmarkProgress}
                orbitProgress={orbitProgress}
                navyColor={navyColor}
                amberColor={amberColor}
                gapColor={bgColor}
              />
            </SvgErrorBoundary>

            {/* Stacked identical "Packitfy" Text layers preserve exact kerning while staggering "Packit" & "fy" */}
            <View style={styles.wordmarkAnchor}>
              <Animated.Text style={[styles.wordmark, { color: navyColor }, packitStyle]}>
                Packit<Text style={styles.transparentText}>fy</Text>
              </Animated.Text>
              <Animated.Text
                style={[
                  styles.wordmark,
                  styles.wordmarkOverlay,
                  styles.transparentText,
                  fyStyle,
                ]}
              >
                Packit<Text style={{ color: amberColor }}>fy</Text>
              </Animated.Text>
            </View>
          </>
        ) : (
          <Animated.View style={[styles.fallbackWrap, fallbackStyle]}>
            {fallbackSplashSource !== null ? (
              <Image
                source={fallbackSplashSource}
                style={styles.fallbackLogo}
                resizeMode="contain"
              />
            ) : (
              <Text style={[styles.wordmark, { color: navyColor }]}>
                Packit<Text style={{ color: amberColor }}>fy</Text>
              </Text>
            )}
          </Animated.View>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
  },
  centerStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmarkAnchor: {
    position: 'absolute',
    top: '50%',
    marginTop: LOGO_HEIGHT / 2 + 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    fontFamily: 'Figtree_800ExtraBold',
    fontSize: 40,
    letterSpacing: -0.8,
  },
  wordmarkOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  transparentText: {
    color: 'transparent',
  },
  fallbackWrap: {
    width: LOGO_WIDTH,
    height: LOGO_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackLogo: {
    width: LOGO_WIDTH,
    height: LOGO_HEIGHT,
  },
});
