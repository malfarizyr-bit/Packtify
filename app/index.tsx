import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Moon, Settings, Sun } from 'lucide-react-native';
import ScreenBackground from '../components/ScreenBackground';
import PrimaryButton from '../components/PrimaryButton';
import Logo from '../components/Logo';
import { Trip, Item } from '../store/types';
import { getTrips, getItems } from '../store/storage';
import { seedIfEmpty } from '../store/seed';
import { formatDate } from '../utils/date';
import {
  FontFamily,
  FontSize,
  Radius,
  Spacing,
  ThemeColors,
  TouchTarget,
} from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';

interface TripWithProgress extends Trip {
  packed: number;
  total: number;
}

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, isDark, setThemeMode } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [trips, setTrips] = useState<TripWithProgress[]>([]);
  const [loadError, setLoadError] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoadError(false);
      // Seed on first run
      await seedIfEmpty();

      const [allTrips, allItems] = await Promise.all([getTrips(), getItems()]);

      // Attach progress and sort by departureDate ascending
      const withProgress: TripWithProgress[] = allTrips
        .map((trip) => {
          const tripItems: Item[] = allItems.filter((i) => i.tripId === trip.id);
          return {
            ...trip,
            packed: tripItems.filter((i) => i.packed).length,
            total: tripItems.length,
          };
        })
        .sort((a, b) => a.departureDate.localeCompare(b.departureDate));

      setTrips(withProgress);
    } catch {
      setLoadError(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const renderTrip = ({ item: trip }: { item: TripWithProgress }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/trip/${trip.id}/items`)}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`Lihat packing list ${trip.name}`}
    >
      {/* Edit pencil — independent hit area */}
      <TouchableOpacity
        style={styles.editButton}
        onPress={() => router.push(`/trip/${trip.id}/edit`)}
        hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
        accessibilityLabel={`Edit liburan ${trip.name}`}
        accessibilityRole="button"
      >
        <Ionicons name="pencil-outline" size={18} color={colors.textSecondary} />
      </TouchableOpacity>

      <Text style={styles.tripName}>{trip.name}</Text>
      <Text style={styles.tripDate}>{formatDate(trip.departureDate)}</Text>
      <Text style={styles.tripProgress}>
        {trip.packed} dari {trip.total} barang sudah dibawa
      </Text>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${trip.total ? (trip.packed / trip.total) * 100 : 0}%` }]} />
      </View>
    </TouchableOpacity>
  );

  return (
    <ScreenBackground>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + Spacing.lg }]}>
        <TouchableOpacity
          style={[styles.settingsButton, styles.themeButton, { top: insets.top + Spacing.lg }]}
          onPress={() => { void setThemeMode(isDark ? 'light' : 'dark'); }}
          accessibilityRole="button"
          accessibilityLabel={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
          hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
        >
          {isDark
            ? <Sun size={22} color={colors.accent} />
            : <Moon size={22} color={colors.accent} />}
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.settingsButton, { top: insets.top + Spacing.lg }]}
          onPress={() => router.push('/settings' as never)}
          accessibilityRole="button"
          accessibilityLabel="Pengaturan"
          hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
        >
          <Settings size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitle}>
          <Logo variant="full" size={120} />
        </View>
        <Text style={styles.subtitle}>
          Pilih liburan untuk melihat packing list
        </Text>
      </View>

      {/* Trip list */}
      <FlatList
        data={trips}
        keyExtractor={(t) => t.id}
        renderItem={renderTrip}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 80 + Spacing.lg },
        ]}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              {loadError
                ? 'Gagal memuat daftar liburan dari penyimpanan perangkat.'
                : 'Belum ada liburan. Buat liburan pertamamu dan mulai siapkan barang bawaan.'}
            </Text>
          </View>
        }
      />

      {/* Sticky bottom button */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: insets.bottom + Spacing.md },
        ]}
      >
        <PrimaryButton
          label="+ Buat liburan"
          onPress={() => router.push('/trip/create')}
        />
      </View>
    </ScreenBackground>
  );
}

const makeStyles = (Colors: ThemeColors) =>
  StyleSheet.create({
    header: {
      paddingHorizontal: Spacing.xl,
      paddingBottom: Spacing.lg,
      position: 'relative',
    },
    settingsButton: {
      position: 'absolute',
      right: Spacing.lg,
      width: TouchTarget,
      height: TouchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 10,
    },
    themeButton: {
      left: Spacing.lg,
      right: undefined,
    },
  headerTitle: {
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  subtitle: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderDefault,
    padding: Spacing.lg,
    position: 'relative',
  },
  progressTrack: { height: 4, borderRadius: Radius.full, backgroundColor: Colors.separator, marginTop: Spacing.md, overflow: 'hidden' },
  progressFill: { height: 4, backgroundColor: Colors.accent, borderRadius: Radius.full },
  editButton: {
    position: 'absolute',
    top: Spacing.md,
    right: Spacing.md,
    width: TouchTarget,
    height: TouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  tripName: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
    paddingRight: TouchTarget,
  },
  tripDate: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
  },
  tripProgress: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  emptyState: {
    paddingTop: Spacing.xxxl,
    paddingHorizontal: Spacing.lg,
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
