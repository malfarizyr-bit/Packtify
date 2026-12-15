import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

interface ScreenBackgroundProps {
  children: React.ReactNode;
}

export default function ScreenBackground({ children }: ScreenBackgroundProps) {
  const { colors } = useTheme();
  return <View style={[styles.plain, { backgroundColor: colors.background }]}>{children}</View>;
}

const styles = StyleSheet.create({
  plain: { flex: 1 },
});
