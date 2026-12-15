import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  View,
  FlatList,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ScreenBackground from '../../../../components/ScreenBackground';
import ScreenHeader from '../../../../components/ScreenHeader';
import ProgressSummary from '../../../../components/ProgressSummary';
import ItemRow from '../../../../components/ItemRow';
import FormField from '../../../../components/FormField';
import PrimaryButton from '../../../../components/PrimaryButton';
import { getTripById, getItemsByTripId, updateItem } from '../../../../store/storage';
import { Trip, Item } from '../../../../store/types';
import { formatDate } from '../../../../utils/date';
import { rescheduleTripReminders } from '../../../../utils/reminders';
import { FontFamily, FontSize, Radius, Spacing, ThemeColors } from '../../../../theme/tokens';
import { useTheme } from '../../../../theme/ThemeProvider';

export default function ItemsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { id } = useLocalSearchParams<{ id: string }>();

  const [trip, setTrip] = useState<Trip | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showCategoryFilter, setShowCategoryFilter] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;
    try {
      setLoadError(false);
      const [t, i] = await Promise.all([
        getTripById(id),
        getItemsByTripId(id),
      ]);
      setTrip(t);
      setItems(i);
    } catch {
      setLoadError(true);
    } finally {
      setLoaded(true);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleTogglePacked = async (item: Item) => {
    const updated = { ...item, packed: !item.packed };
    setItems((prev) => prev.map((i) => (i.id === item.id ? updated : i)));
    try {
      await updateItem(updated);
      rescheduleTripReminders(item.tripId);
    } catch {
      setItems((prev) => prev.map((i) => (i.id === item.id ? item : i)));
      Alert.alert('Gagal memperbarui', 'Tidak dapat menyimpan status barang.');
    }
  };

  const handlePressItem = (item: Item) => {
    router.push(`/trip/${id}/items/${item.id}`);
  };

  const packedCount = items.filter((i) => i.packed).length;
  const categories = Array.from(new Set(items.map((item) => item.category))).sort((a, b) => a.localeCompare(b, 'id'));
  const filteredItems = items.filter((item) => {
    const query = searchQuery.trim().toLocaleLowerCase();
    const matchesSearch = !query ||
      `${item.name} ${item.category} ${item.notes ?? ''}`.toLocaleLowerCase().includes(query);
    const matchesCategory = !selectedCategory || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <ScreenBackground>
      <ScreenHeader
        title={trip?.name ?? ''}
        subtitle={trip ? formatDate(trip.departureDate) : ''}
        showBack
      />

      {trip?.notes?.trim() ? (
        <View style={styles.tripNote}>
          <Text style={styles.tripNoteLabel}>Catatan liburan</Text>
          <Text style={styles.tripNoteText}>{trip.notes}</Text>
        </View>
      ) : null}

      <ProgressSummary packed={packedCount} total={items.length} />

      {items.length > 0 && (
        <View style={styles.tools}>
          <FormField
            label="Cari barang"
            placeholder="Cari nama, kategori, atau catatan"
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            autoCorrect={false}
          />
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setShowCategoryFilter(true)}
            accessibilityRole="button"
            accessibilityLabel={`Filter kategori: ${selectedCategory ?? 'Semua kategori'}`}
          >
            <Text style={styles.filterButtonText}>
              {selectedCategory ?? 'Semua kategori'}
            </Text>
            <Text style={styles.filterButtonHint}>Filter kategori</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={filteredItems}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => (
          <ItemRow
            item={item}
            onTogglePacked={handleTogglePacked}
            onPress={handlePressItem}
          />
        )}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 80 + Spacing.lg },
        ]}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              {loadError
                ? 'Gagal memuat data barang dari penyimpanan perangkat.'
                : loaded && !trip
                  ? 'Liburan tidak ditemukan atau sudah dihapus.'
                  : items.length === 0
                    ? 'Belum ada barang. Tambahkan barang yang ingin kamu bawa.'
                    : 'Tidak ada barang yang cocok.'}
            </Text>
          </View>
        }
        style={styles.list}
      />

      {/* Sticky bottom button */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + Spacing.md }]}>
        <PrimaryButton
          label="+ Tambah barang"
          onPress={() => router.push(`/trip/${id}/items/add`)}
        />
      </View>

      <Modal
        visible={showCategoryFilter}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCategoryFilter(false)}
      >
        <View style={styles.filterOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowCategoryFilter(false)}
            accessibilityLabel="Tutup filter kategori"
          />
          <View style={[styles.filterSheet, { paddingBottom: insets.bottom + Spacing.xl }]}>
            <Text style={styles.filterTitle}>Filter kategori</Text>
            <ScrollView>
              {[null, ...categories].map((category) => (
                <TouchableOpacity
                  key={category ?? 'all'}
                  style={styles.filterOption}
                  onPress={() => {
                    setSelectedCategory(category);
                    setShowCategoryFilter(false);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: selectedCategory === category }}
                >
                  <Text style={[
                    styles.filterOptionText,
                    selectedCategory === category && styles.filterOptionSelected,
                  ]}>
                    {category ?? 'Semua kategori'}
                  </Text>
                  {selectedCategory === category ? <Text style={styles.filterCheck}>✓</Text> : null}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScreenBackground>
  );
}

const makeStyles = (Colors: ThemeColors) =>
  StyleSheet.create({
  list: { flex: 1 },
  listContent: { paddingTop: Spacing.sm },
  tools: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
  },
  filterButton: {
    minHeight: 48,
    marginBottom: Spacing.sm,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.textPrimary,
    borderRadius: Radius.md,
  },
  filterButtonText: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
  },
  filterButtonHint: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  filterOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  filterSheet: {
    maxHeight: '70%',
    padding: Spacing.xl,
    backgroundColor: Colors.background,
    borderTopLeftRadius: Radius.md,
    borderTopRightRadius: Radius.md,
  },
  filterTitle: {
    marginBottom: Spacing.sm,
    fontFamily: FontFamily.bold,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
  },
  filterOption: {
    minHeight: 48,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.separator,
  },
  filterOptionText: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
  },
  filterOptionSelected: { fontFamily: FontFamily.semiBold },
  filterCheck: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.md,
    color: Colors.accent,
  },
  tripNote: {
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
    padding: Spacing.md,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.borderDefault,
    borderRadius: Radius.md,
    gap: Spacing.xs,
  },
  tripNoteLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
  },
  tripNoteText: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textSecondary,
  },
  emptyState: {
    paddingTop: Spacing.xxxl,
    paddingHorizontal: Spacing.xl,
    alignItems: 'flex-start',
  },
  emptyText: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textSecondary,
    textAlign: 'left',
    lineHeight: 22,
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
  },
  });
