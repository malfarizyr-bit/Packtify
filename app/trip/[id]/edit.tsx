import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Platform,
  Switch,
  Alert,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import ScreenBackground from '../../../components/ScreenBackground';
import ScreenHeader from '../../../components/ScreenHeader';
import FormField from '../../../components/FormField';
import PrimaryButton from '../../../components/PrimaryButton';
import SecondaryButton from '../../../components/SecondaryButton';
import DangerButton from '../../../components/DangerButton';
import ConfirmDialog from '../../../components/ConfirmDialog';
import { getTripById, updateTrip, deleteTrip } from '../../../store/storage';
import { Trip, TripType, TRIP_TYPES } from '../../../store/types';
import { formatDate, toISODateString } from '../../../utils/date';
import { cancelTripReminder, rescheduleTripReminders } from '../../../utils/reminders';
import {
  FontFamily,
  FontSize,
  Radius,
  Spacing,
  ThemeColors,
} from '../../../theme/tokens';
import { useTheme } from '../../../theme/ThemeProvider';

export default function EditTripScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { id } = useLocalSearchParams<{ id: string }>();

  const [trip, setTrip] = useState<Trip | null>(null);
  const [name, setName] = useState('');
  const [tripType, setTripType] = useState<TripType | undefined>(undefined);
  const [departureDate, setDepartureDate] = useState('');
  const [notes, setNotes] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTypePicker, setShowTypePicker] = useState(false);
  const [nameError, setNameError] = useState('');
  const [dateError, setDateError] = useState('');
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  useEffect(() => {
    if (!id) return;
    getTripById(id)
      .then((t) => {
        if (t) {
          setTrip(t);
          setName(t.name);
          setTripType(t.tripType);
          setDepartureDate(t.departureDate);
          setNotes(t.notes ?? '');
          setReminderEnabled(Platform.OS !== 'web' && (t.reminderEnabled ?? false));
        }
      })
      .catch(() => {
        Alert.alert('Gagal memuat', 'Tidak dapat membaca data liburan.');
      });
  }, [id]);

  const validate = (): boolean => {
    let valid = true;
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError('Nama liburan tidak boleh kosong');
      valid = false;
    } else if (trimmed.length > 50) {
      setNameError('Nama maksimal 50 karakter');
      valid = false;
    } else {
      setNameError('');
    }
    if (!departureDate) {
      setDateError('Tanggal berangkat wajib diisi');
      valid = false;
    } else {
      setDateError('');
    }
    return valid;
  };

  const handleSave = async () => {
    if (!validate() || !trip) return;
    setLoading(true);
    try {
      const updated: Trip = {
        ...trip,
        name: name.trim(),
        tripType,
        notes: notes.trim(),
        reminderEnabled: Platform.OS !== 'web' && reminderEnabled,
        departureDate,
        updatedAt: new Date().toISOString(),
      };
      await updateTrip(updated);
      rescheduleTripReminders(updated.id);
      router.back();
    } catch {
      Alert.alert('Gagal menyimpan', 'Tidak dapat memperbarui data liburan. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleDateChange = (_: any, selected?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (selected) {
      setDepartureDate(toISODateString(selected));
      setDateError('');
    }
  };

  const handleDeleteTrip = async () => {
    if (!trip || deleting || loading) return;
    setDeleting(true);
    try {
      await cancelTripReminder(trip.id);
      await deleteTrip(trip.id);
      setShowDeleteDialog(false);
      router.back();
    } catch {
      setDeleting(false);
      Alert.alert('Tidak dapat menghapus liburan', 'Silakan coba lagi.');
    }
  };

  if (!trip) return null;

  return (
    <ScreenBackground>
      <ScreenHeader title="Edit liburan" subtitle={trip.name} showBack />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + 160 },
          ]}
          keyboardShouldPersistTaps="handled"
        >
        {/* Nama liburan */}
        <FormField
          label="Nama liburan"
          placeholder="Liburan ke Yogyakarta"
          value={name}
          onChangeText={(t) => {
            setName(t);
            if (t.trim()) setNameError('');
          }}
          error={nameError}
          maxLength={50}
          returnKeyType="done"
          autoCorrect={false}
        />

        {/* Jenis perjalanan */}
        <View style={styles.fieldWrapper}>
          <Text style={styles.fieldLabel}>Jenis perjalanan</Text>
          <TouchableOpacity
            style={styles.selectBox}
            onPress={() => setShowTypePicker(true)}
            accessibilityRole="button"
            accessibilityLabel="Pilih jenis perjalanan"
          >
            <Text style={[styles.selectText, !tripType && styles.placeholder]}>
              {tripType ?? 'Pilih jenis perjalanan'}
            </Text>
            <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Tanggal berangkat */}
        <View style={styles.fieldWrapper}>
          <Text style={styles.fieldLabel}>Tanggal berangkat</Text>
          <TouchableOpacity
            style={[styles.selectBox, dateError ? styles.selectError : null]}
            onPress={() => setShowDatePicker(true)}
            accessibilityRole="button"
            accessibilityLabel="Pilih tanggal berangkat"
          >
            <Text style={[styles.selectText, !departureDate && styles.placeholder]}>
              {departureDate ? formatDate(departureDate) : 'Pilih tanggal'}
            </Text>
            <Ionicons name="calendar-outline" size={18} color={colors.textSecondary} />
          </TouchableOpacity>
          {dateError ? <Text style={styles.errorText}>{dateError}</Text> : null}
        </View>
        <FormField
          label="Catatan liburan (opsional)"
          placeholder="Contoh: ukuran koper kabin"
          value={notes}
          onChangeText={setNotes}
          multiline
          maxLength={500}
        />
        {Platform.OS !== 'web' && (
          <View style={styles.reminderRow}>
            <View style={styles.reminderCopy}>
              <Text style={styles.fieldLabel}>Pengingat barang belum dicentang</Text>
              <Text style={styles.reminderDescription}>
                1 hari sebelum keberangkatan, pukul 09.00
              </Text>
            </View>
            <Switch
              value={reminderEnabled}
              onValueChange={setReminderEnabled}
              trackColor={{ false: colors.separator, true: colors.accent }}
              thumbColor={colors.background}
              accessibilityLabel="Pengingat barang belum dicentang"
            />
          </View>
        )}
        <DangerButton
          label="Hapus liburan"
          onPress={() => setShowDeleteDialog(true)}
          disabled={deleting || loading}
        />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom buttons */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + Spacing.md }]}>
        <PrimaryButton label="Simpan liburan" onPress={handleSave} loading={loading} />
        <SecondaryButton label="Batal" onPress={() => router.back()} />
      </View>

      {/* Date picker — Android */}
      {showDatePicker && Platform.OS === 'android' && (
        <DateTimePicker
          value={departureDate ? new Date(departureDate) : new Date()}
          mode="date"
          display="default"
          onChange={handleDateChange}
        />
      )}

      {/* Date picker — iOS modal */}
      {Platform.OS === 'ios' && (
        <Modal
          visible={showDatePicker}
          transparent
          animationType="slide"
          onRequestClose={() => setShowDatePicker(false)}
        >
          <View style={styles.iosPickerOverlay}>
            <View style={styles.iosPickerContainer}>
              <View style={styles.iosPickerHeader}>
                <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                  <Text style={styles.iosPickerDone}>Selesai</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={departureDate ? new Date(departureDate) : new Date()}
                mode="date"
                display="spinner"
                onChange={handleDateChange}
                locale="id-ID"
                themeVariant={isDark ? 'dark' : 'light'}
                style={styles.iosPicker}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* Trip type picker modal */}
      <Modal
        visible={showTypePicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTypePicker(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowTypePicker(false)}
        >
          <View style={[styles.pickerSheet, { paddingBottom: insets.bottom + Spacing.xl }]}>
            <Text style={styles.pickerTitle}>Jenis perjalanan</Text>
            <TouchableOpacity
              style={styles.pickerOption}
              onPress={() => { setTripType(undefined); setShowTypePicker(false); }}
            >
              <Text style={[styles.pickerOptionText, styles.placeholder]}>
                (tidak dipilih)
              </Text>
            </TouchableOpacity>
            {TRIP_TYPES.map((t) => (
              <TouchableOpacity
                key={t}
                style={styles.pickerOption}
                onPress={() => { setTripType(t); setShowTypePicker(false); }}
              >
                <Text style={[
                  styles.pickerOptionText,
                  tripType === t && styles.pickerSelected,
                ]}>
                  {t}
                </Text>
                {tripType === t && (
                  <Ionicons name="checkmark" size={18} color={colors.green} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      <ConfirmDialog
        visible={showDeleteDialog}
        title="Hapus liburan ini?"
        message="Liburan beserta semua barang di dalamnya akan dihapus. Tindakan ini tidak dapat dibatalkan."
        confirmLabel="Hapus liburan"
        cancelLabel="Batal"
        onConfirm={handleDeleteTrip}
        onCancel={() => setShowDeleteDialog(false)}
        dangerous
      />
    </ScreenBackground>
  );
}

const makeStyles = (Colors: ThemeColors) => StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md },
  fieldWrapper: { marginBottom: Spacing.lg },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.borderDefault,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  reminderCopy: { flex: 1, gap: Spacing.xs },
  reminderDescription: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  fieldLabel: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  selectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderDefault,
    paddingHorizontal: Spacing.md,
    minHeight: 48,
    justifyContent: 'space-between',
  },
  selectError: { borderColor: Colors.borderDanger },
  selectText: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
  },
  placeholder: { color: Colors.textSecondary },
  errorText: {
    marginTop: Spacing.xs,
    fontFamily: FontFamily.regular,
    fontSize: FontSize.sm,
    color: Colors.red,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'flex-end',
  },
  pickerSheet: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    padding: Spacing.xl,
    gap: Spacing.xs,
  },
  pickerTitle: {
    fontFamily: FontFamily.bold,
    fontSize: FontSize.md,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.separator,
  },
  pickerOptionText: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
  },
  pickerSelected: {
    fontFamily: FontFamily.semiBold,
    color: Colors.green,
  },
  iosPickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'flex-end',
  },
  iosPickerContainer: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
  },
  iosPickerHeader: {
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.separator,
    alignItems: 'flex-end',
  },
  iosPickerDone: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.base,
    color: Colors.green,
  },
  iosPicker: {
    height: 220,
  },
});
