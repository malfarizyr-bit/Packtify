import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FontFamily, FontSize, Radius, Spacing } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';

type StatusVariant = 'packed' | 'unpacked';

interface StatusBadgeProps {
  status: StatusVariant;
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const { colors } = useTheme();
  const isPacked = status === 'packed';

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: isPacked ? colors.greenBg : colors.yellowBg },
      ]}
    >
      <Text
        style={[
          styles.text,
          { color: isPacked ? colors.greenText : colors.yellowText },
        ]}
      >
        {isPacked ? 'Sudah dibawa' : 'Belum dibawa'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
    alignSelf: 'flex-start',
  },
  text: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.sm,
  },
});
