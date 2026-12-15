import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ScreenBackground from '../../../../components/ScreenBackground';
import ScreenHeader from '../../../../components/ScreenHeader';
import Card from '../../../../components/Card';
import StatusBadge from '../../../../components/StatusBadge';
import PrimaryButton from '../../../../components/PrimaryButton';
import DangerButton from '../../../../components/DangerButton';
import ConfirmDialog from '../../../../components/ConfirmDialog';
import { getTripById, getItemById, updateItem, deleteItem } from '../../../../store/storage';
import { rescheduleTripReminders } from '../../../../utils/reminders';
import { Trip, Item } from '../../../../store/types';
import {
  FontFamily,
  FontSize,
  Spacing,
  Radius,
  ThemeColors,
} from '../../../../theme/tokens';
import { useTheme } from '../../../../theme/ThemeProvider';

export default function ItemDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { id, itemId } = useLocalSearchParams<{ id: string; itemId: string }>();

  const [trip, setTrip] = useState<Trip | null>(null);
  const [item, setItem] = useState<Item | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadData = useCallback(async () => {
    if (!id || !itemId) return;
    const [t, i] = await Promise.all([
      getTripById(id),
      getItemById(itemId),
    ]);
    setTrip(t);
    setItem(i);
  }, [id, itemId]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleTogglePacked = async () => {
    if (!item) return;
    setLoading(true);
    const updated = { ...item, packed: !item.packed };
    setItem(updated);
    await updateItem(updated);
    rescheduleTripReminders(updated.tripId);
    setLoading(false);
  };

  const handleDelete = async () => {
    if (!itemId) return;
    await deleteItem(itemId);
    if (id) rescheduleTripReminders(id);
    setShowDeleteDialog(false);
    router.back();
  };

  if (!item || !trip) return null;

  return (
    <ScreenBackground>
      <ScreenHeader
        title="Detail barang"
        subtitle={trip.name}
        showBack
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 180 },
        ]}
      >
        {/* Detail card */}
        <Card style={styles.detailCard}>
          <Text style={styles.itemName}>{item.name}</Text>

          <View style={styles.separator} />

          {item.notes?.trim() ? (
            <>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Catatan</Text>
                <Text style={[styles.rowValue, styles.notesValue]}>{item.notes}</Text>
              </View>
              <View style={styles.separator} />
            </>
          ) : null}

          <View style={styles.row}>
            <Text style={styles.rowLabel}>Jumlah</Text>
            <Text style={styles.rowValue}>{item.quantity}</Text>
          </View>

          <View style={styles.separator} />

          <View style={styles.row}>
            <Text style={styles.rowLabel}>Kategori</Text>
            <Text style={styles.rowValue}>{item.category}</Text>
          </View>

          <View style={styles.separator} />

          <View style={styles.row}>
            <Text style={styles.rowLabel}>Status</Text>
            <StatusBadge status={item.packed ? 'packed' : 'unpacked'} />
          </View>
        </Card>
      </ScrollView>

      {/* Bottom buttons */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + Spacing.md }]}>
        <PrimaryButton
          label={item.packed ? 'Batalkan centang' : 'Centang barang'}
          onPress={handleTogglePacked}
          loading={loading}
        />
        <DangerButton
          label="Hapus barang"
          onPress={() => setShowDeleteDialog(true)}
        />
      </View>

      {/* Confirm delete dialog */}
      <ConfirmDialog
        visible={showDeleteDialog}
        title="Hapus barang ini?"
        confirmLabel="Hapus"
        cancelLabel="Batal"
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteDialog(false)}
        dangerous
      />
    </ScreenBackground>
  );
}

const makeStyles = (Colors: ThemeColors) => StyleSheet.create({
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
  detailCard: {
    gap: 0,
  },
  itemName: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.lg,
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  separator: {
    height: 1,
    backgroundColor: Colors.separator,
    marginVertical: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
  },
  rowLabel: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textSecondary,
  },
  rowValue: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
  },
  notesValue: {
    flex: 1,
    textAlign: 'right',
    marginLeft: Spacing.xl,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.separator,
    gap: Spacing.sm,
  },
});
