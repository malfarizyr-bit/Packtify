import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Card from './Card';
import { FontFamily, FontSize, Spacing, Radius } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';

interface ProgressSummaryProps {
  packed: number;
  total: number;
}

export default function ProgressSummary({ packed, total }: ProgressSummaryProps) {
  const { colors } = useTheme();
  const progress = total ? (packed / total) * 100 : 0;

  return (
    <Card style={styles.card}>
      <View style={styles.heading}>
        <Text style={[styles.leftLabel, { color: colors.textSecondary }]}>
          Sudah dibawa
        </Text>
        <Text style={[styles.rightValue, { color: colors.textPrimary }]}>
          {packed} dari {total}
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: colors.line }]}>
        <View
          style={[
            styles.fill,
            { backgroundColor: colors.accent, width: `${progress}%` },
          ]}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
    paddingVertical: Spacing.md,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  leftLabel: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
  },
  rightValue: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.md,
  },
  track: {
    height: 4,
    borderRadius: Radius.full,
    marginTop: Spacing.md,
    overflow: 'hidden',
  },
  fill: {
    height: 4,
    borderRadius: Radius.full,
  },
});
