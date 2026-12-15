import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import LogoIconSvg, { LOGO_WIDTH } from './LogoIconSvg';

export interface LogoProps {
  /** Icon width in dp (height scales proportionally by 355/550). Defaults to 144. */
  size?: number;
  /** "icon" = SVG icon only; "full" = SVG icon + "Packitfy" wordmark. */
  variant?: 'icon' | 'full';
}

/**
 * Unified Packitfy brand logo component backed by LogoIconSvg.
 * Uses transparent background so it renders cleanly in both light and dark themes.
 */
export default function Logo({ size = 144, variant = 'icon' }: LogoProps) {
  const { colors } = useTheme();

  const navyColor = colors.textPrimary;
  const amberColor = colors.accent;
  const gapColor = colors.background;

  const wordmarkFontSize = Math.round((size / LOGO_WIDTH) * 40);

  return (
    <View style={styles.container}>
      <LogoIconSvg
        width={size}
        navyColor={navyColor}
        amberColor={amberColor}
        gapColor={gapColor}
      />
      {variant === 'full' && (
        <Text
          style={[
            styles.wordmark,
            {
              fontSize: wordmarkFontSize,
              color: navyColor,
              marginTop: Math.round(size * 0.05),
            },
          ]}
        >
          Packit<Text style={{ color: amberColor }}>fy</Text>
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: {
    fontFamily: 'Figtree_800ExtraBold',
    letterSpacing: -0.8,
  },
});
