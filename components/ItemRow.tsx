import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Item } from '../store/types';
import { FontFamily, FontSize, Spacing, TouchTarget } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';

interface ItemRowProps {
  item: Item;
  onTogglePacked: (item: Item) => void;
  onPress: (item: Item) => void;
}

export default function ItemRow({ item, onTogglePacked, onPress }: ItemRowProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.row, { borderBottomColor: colors.line }]}>
      {/* Checkbox — independent touch area */}
      <TouchableOpacity
        style={styles.checkboxArea}
        onPress={() => onTogglePacked(item)}
        accessibilityLabel={
          item.packed
            ? 'Sudah dibawa, ketuk untuk membatalkan'
            : 'Belum dibawa, ketuk untuk mencentang'
        }
        accessibilityRole="checkbox"
        accessibilityState={{ checked: item.packed }}
        hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
      >
        {item.packed ? (
          <View style={[styles.checkedCircle, { backgroundColor: colors.success }]}>
            <Ionicons name="checkmark" size={16} color={colors.primaryText} />
          </View>
        ) : (
          <View
            style={[
              styles.uncheckedCircle,
              { borderColor: colors.line, backgroundColor: colors.background },
            ]}
          />
        )}
      </TouchableOpacity>

      {/* Row body — taps to detail */}
      <TouchableOpacity
        style={styles.rowBody}
        onPress={() => onPress(item)}
        accessibilityRole="button"
        accessibilityLabel={`Detail barang ${item.name}`}
      >
        <View style={styles.nameBlock}>
          <Text
            style={[
              styles.itemName,
              { color: item.packed ? colors.textSecondary : colors.textPrimary },
              item.packed && styles.packed,
            ]}
            numberOfLines={1}
          >
            {item.name}
          </Text>
          <Text
            style={[
              styles.category,
              { color: colors.textSecondary },
              item.packed && styles.packedSecondary,
            ]}
            numberOfLines={1}
          >
            {item.category}
          </Text>
        </View>
        <Text
          style={[
            styles.quantity,
            { color: colors.textSecondary },
            item.packed && styles.packedSecondary,
          ]}
        >
          x{item.quantity}
        </Text>
        <Ionicons
          name="chevron-forward"
          size={16}
          color={colors.textSecondary}
          style={styles.chevron}
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TouchTarget,
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
  },
  checkboxArea: {
    width: TouchTarget,
    height: TouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.sm,
  },
  uncheckedCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
  },
  checkedCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TouchTarget,
  },
  nameBlock: {
    flex: 1,
    paddingVertical: Spacing.md,
    gap: 2,
  },
  itemName: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.base,
  },
  category: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
  },
  packed: {
    textDecorationLine: 'line-through',
  },
  packedSecondary: {
    opacity: 0.6,
  },
  quantity: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    marginRight: Spacing.xs,
  },
  chevron: {
    marginLeft: Spacing.xs,
  },
});
