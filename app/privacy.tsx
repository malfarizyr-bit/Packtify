import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ScreenBackground from '../components/ScreenBackground';
import ScreenHeader from '../components/ScreenHeader';
import { FontFamily, FontSize, Spacing, ThemeColors } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';

export default function PrivacyPolicyScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <ScreenBackground>
      <ScreenHeader title="Kebijakan Privasi" showBack />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + Spacing.xxl },
        ]}
      >
        <Text style={styles.body}>TODO: isi kebijakan privasi</Text>
      </ScrollView>
    </ScreenBackground>
  );
}

const makeStyles = (Colors: ThemeColors) =>
  StyleSheet.create({
    scroll: { flex: 1 },
    content: {
      paddingHorizontal: Spacing.lg,
      paddingTop: Spacing.lg,
    },
    body: {
      fontFamily: FontFamily.regular,
      fontSize: FontSize.base,
      color: Colors.textPrimary,
      lineHeight: 22,
    },
  });
