import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import {
  Check,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Moon,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  User,
} from 'lucide-react-native';
import ScreenBackground from '../components/ScreenBackground';
import ScreenHeader from '../components/ScreenHeader';
import FormField from '../components/FormField';
import PrimaryButton from '../components/PrimaryButton';
import SecondaryButton from '../components/SecondaryButton';
import ConfirmDialog from '../components/ConfirmDialog';
import {
  FontFamily,
  FontSize,
  Radius,
  Spacing,
  ThemeColors,
  ThemeMode,
  TouchTarget,
} from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import {
  DEFAULT_PROFILE,
  MAX_PROFILE_NAME_LENGTH,
  UserProfile,
} from '../store/profile';
import { getProfile, updateProfile } from '../services/accountService';
import {
  AppSettings,
  DEFAULT_SETTINGS,
  getSettings,
  ReminderOffsetDays,
  updateSettings,
} from '../store/settings';
import {
  cancelAllReminders,
  getReminderPermissionStatus,
  requestReminderPermission,
  rescheduleAll,
  scheduleTestNotification,
} from '../utils/reminders';
import {
  applyBackupData,
  exportBackupData,
  PackitfyBackup,
  pickAndValidateBackup,
  wipeAllAppData,
} from '../utils/backup';

const THEME_OPTIONS: Array<{ value: ThemeMode; label: string }> = [
  { value: 'light', label: 'Terang' },
  { value: 'dark', label: 'Gelap' },
  { value: 'system', label: 'Ikuti sistem' },
];

const REMINDER_DAY_OPTIONS: Array<{ value: ReminderOffsetDays; label: string }> = [
  { value: 3, label: '3 hari sebelum' },
  { value: 1, label: '1 hari sebelum' },
  { value: 0, label: 'Hari keberangkatan' },
];

function timeStringToDate(time: string): Date {
  const [hStr, mStr] = time.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  const d = new Date();
  d.setHours(Number.isFinite(h) ? h : 8, Number.isFinite(m) ? m : 0, 0, 0);
  return d;
}

function dateToTimeString(date: Date): string {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, isDark, themeMode, setThemeMode } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  // Profile edit modal state
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftPhotoUri, setDraftPhotoUri] = useState<string | null>(null);
  const [profileError, setProfileError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Time picker state
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [testingNotification, setTestingNotification] = useState(false);
  const [testNotificationFeedback, setTestNotificationFeedback] = useState('');

  // Backup / Restore / Wipe state
  const [busyData, setBusyData] = useState(false);
  const [pendingBackup, setPendingBackup] = useState<PackitfyBackup | null>(null);
  const [showWipeModal, setShowWipeModal] = useState(false);
  const [wipeConfirmText, setWipeConfirmText] = useState('');
  const [wiping, setWiping] = useState(false);

  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  const loadAll = useCallback(async () => {
    const [loadedProfile, loadedSettings] = await Promise.all([
      getProfile(),
      getSettings(),
    ]);
    setProfile(loadedProfile);
    setSettings(loadedSettings);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // ─── Profile handlers ───────────────────────────────────────────────────────

  const openProfileEditor = () => {
    setDraftName(profile.name);
    setDraftPhotoUri(profile.photoUri);
    setProfileError('');
    setShowProfileModal(true);
  };

  const handlePickPhoto = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Izin galeri diperlukan',
          'Aktifkan izin foto di pengaturan perangkat untuk memilih foto profil.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.9,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setDraftPhotoUri(result.assets[0].uri);
      }
    } catch {
      Alert.alert('Gagal memilih foto', 'Silakan coba lagi.');
    }
  };

  const handleSaveProfile = async () => {
    const trimmed = draftName.trim();
    if (trimmed.length > MAX_PROFILE_NAME_LENGTH) {
      setProfileError(`Nama maksimal ${MAX_PROFILE_NAME_LENGTH} karakter`);
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await updateProfile({
        name: trimmed,
        photoUri: draftPhotoUri,
      });
      setProfile(updated);
      setShowProfileModal(false);
    } catch {
      Alert.alert('Gagal menyimpan profil', 'Terjadi kesalahan saat menyimpan data.');
    } finally {
      setSavingProfile(false);
    }
  };

  // ─── Notification handlers ──────────────────────────────────────────────────

  const handleToggleReminders = async (nextEnabled: boolean) => {
    if (Platform.OS === 'web') {
      Alert.alert('Tidak didukung', 'Notifikasi lokal hanya tersedia di perangkat seluler.');
      return;
    }

    if (!nextEnabled) {
      const next = await updateSettings({
        reminders: { enabled: false },
      });
      setSettings(next);
      await cancelAllReminders();
      return;
    }

    // Enabling reminders: check permission without nagging if previously denied
    const status = await getReminderPermissionStatus();
    if (status === 'denied' && settings.reminders.permissionDenied) {
      return;
    }

    const granted = await requestReminderPermission();
    if (!granted) {
      const next = await updateSettings({
        reminders: { enabled: false, permissionDenied: true },
      });
      setSettings(next);
      return;
    }

    const next = await updateSettings({
      reminders: { enabled: true, permissionDenied: false },
    });
    setSettings(next);
    await rescheduleAll(true);
  };

  const handleTimeChange = async (_: unknown, selected?: Date) => {
    if (Platform.OS === 'android') {
      setShowTimePicker(false);
    }
    if (!selected) return;
    const formatted = dateToTimeString(selected);
    const next = await updateSettings({
      reminders: { time: formatted },
    });
    setSettings(next);
    if (next.reminders.enabled) {
      await rescheduleAll();
    }
  };

  const handleToggleDayOffset = async (offset: ReminderOffsetDays) => {
    const currentDays = settings.reminders.daysBefore;
    const exists = currentDays.includes(offset);
    const nextDays = exists
      ? currentDays.filter((d) => d !== offset)
      : [...currentDays, offset].sort((a, b) => b - a);

    const next = await updateSettings({
      reminders: { daysBefore: nextDays },
    });
    setSettings(next);
    if (next.reminders.enabled) {
      await rescheduleAll();
    }
  };

  const handleTestNotification = async () => {
    if (testingNotification) return;
    setTestingNotification(true);
    setTestNotificationFeedback('');
    try {
      if (Platform.OS === 'web') {
        setTestNotificationFeedback('Notifikasi lokal hanya tersedia di perangkat seluler.');
        return;
      }

      let permission = await getReminderPermissionStatus();
      if (permission !== 'granted') {
        const granted = await requestReminderPermission();
        permission = granted ? 'granted' : await getReminderPermissionStatus();
      }

      if (permission !== 'granted') {
        setTestNotificationFeedback('Izin notifikasi belum aktif. Aktifkan izin Packitfy di pengaturan sistem, lalu coba lagi.');
        Alert.alert(
          'Izin notifikasi belum aktif',
          'Aktifkan izin notifikasi Packitfy di pengaturan perangkat agar notifikasi uji dapat ditampilkan.',
          [
            { text: 'Nanti', style: 'cancel' },
            { text: 'Buka pengaturan', onPress: () => { void Linking.openSettings(); } },
          ]
        );
        return;
      }

      const result = await scheduleTestNotification();
      setTestNotificationFeedback(
        result.channelReady
          ? 'Berhasil dijadwalkan. Notifikasi uji akan muncul dalam beberapa detik.'
          : 'Notifikasi uji sudah dicoba dijadwalkan, tetapi channel Android gagal disiapkan. Expo Go Android memiliki keterbatasan pada channel/notifikasi; uji juga melalui build APK atau development build.'
      );
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.warn('[Packitfy] Gagal menjadwalkan notifikasi uji:', error);
      const expoGoNote = Platform.OS === 'android'
        ? ' Expo Go Android memiliki keterbatasan pada channel/notifikasi; uji juga melalui build APK atau development build.'
        : '';
      setTestNotificationFeedback(`Gagal menjadwalkan notifikasi uji: ${errorMessage}.${expoGoNote}`);
    } finally {
      setTestingNotification(false);
    }
  };

  // ─── Data handlers ──────────────────────────────────────────────────────────

  const handleExport = async () => {
    if (busyData) return;
    setBusyData(true);
    try {
      await exportBackupData();
    } catch {
      Alert.alert('Gagal mengekspor', 'Tidak dapat membuat atau membagikan file cadangan.');
    } finally {
      setBusyData(false);
    }
  };

  const handleImportPick = async () => {
    if (busyData) return;
    setBusyData(true);
    try {
      const result = await pickAndValidateBackup();
      if (result.status === 'invalid') {
        Alert.alert('Impor gagal', 'File cadangan tidak valid');
      } else if (result.status === 'valid') {
        setPendingBackup(result.backup);
      }
    } catch {
      Alert.alert('Impor gagal', 'File cadangan tidak valid');
    } finally {
      setBusyData(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!pendingBackup) return;
    const backup = pendingBackup;
    setPendingBackup(null);
    setBusyData(true);
    try {
      await applyBackupData(backup);
      Alert.alert('Impor berhasil', 'Data liburan dan barang telah dipulihkan.');
    } catch {
      Alert.alert('Impor gagal', 'Terjadi kesalahan saat menyimpan data.');
    } finally {
      setBusyData(false);
    }
  };

  const handleConfirmWipe = async () => {
    if (wipeConfirmText.trim() !== 'HAPUS' || wiping) return;
    setWiping(true);
    try {
      await wipeAllAppData();
      setProfile(DEFAULT_PROFILE);
      setSettings((prev) => ({
        ...DEFAULT_SETTINGS,
        themeMode: prev.themeMode,
      }));
      setShowWipeModal(false);
      setWipeConfirmText('');
      router.replace('/');
    } catch {
      Alert.alert('Gagal menghapus', 'Terjadi kesalahan saat menghapus data.');
    } finally {
      setWiping(false);
    }
  };

  const dangerBtnTextColor = isDark ? colors.background : '#FFFFFF';

  return (
    <ScreenBackground>
      <ScreenHeader title="Pengaturan" showBack />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + Spacing.xxxl },
        ]}
      >
        {/* ─── PROFIL ──────────────────────────────────────────────────────── */}
        <Text style={styles.sectionTitle}>Profil</Text>
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.row}
            onPress={openProfileEditor}
            accessibilityRole="button"
            accessibilityLabel="Edit profil"
          >
            <View style={styles.profileLeft}>
              {profile.photoUri ? (
                <Image
                  source={{ uri: profile.photoUri }}
                  style={styles.avatarImage}
                  accessibilityLabel="Foto profil"
                />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <User size={22} color={colors.textSecondary} />
                </View>
              )}
              <View style={styles.profileText}>
                <Text style={styles.rowTitle}>
                  {profile.name ? profile.name : 'Mode tamu'}
                </Text>
                <Text style={styles.rowSubtitle}>
                  Ketuk untuk mengubah nama dan foto
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* ─── TAMPILAN ────────────────────────────────────────────────────── */}
        <Text style={styles.sectionTitle}>Tampilan</Text>
        <View style={styles.section}>
          {THEME_OPTIONS.map((opt, idx) => {
            const selected = themeMode === opt.value;
            const IconComp =
              opt.value === 'light'
                ? Sun
                : opt.value === 'dark'
                  ? Moon
                  : Smartphone;
            return (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.row,
                  idx < THEME_OPTIONS.length - 1 && styles.rowBorder,
                ]}
                onPress={() => setThemeMode(opt.value)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`Tema ${opt.label}`}
              >
                <View style={styles.rowLeft}>
                  <IconComp size={18} color={colors.textSecondary} />
                  <Text style={styles.rowTitle}>{opt.label}</Text>
                </View>
                {selected && <Check size={18} color={colors.accent} />}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ─── NOTIFIKASI ──────────────────────────────────────────────────── */}
        <Text style={styles.sectionTitle}>Notifikasi</Text>
        <View style={styles.section}>
          <View style={[styles.row, styles.rowBorder]}>
            <View style={styles.rowTextWrap}>
              <Text style={styles.rowTitle}>Pengingat packing</Text>
              <Text style={styles.rowSubtitle}>
                Ingatkan barang yang belum dibawa
              </Text>
            </View>
            <Switch
              value={settings.reminders.enabled}
              onValueChange={handleToggleReminders}
              trackColor={{ false: colors.line, true: colors.accent }}
              thumbColor={colors.background}
              accessibilityLabel="Pengingat packing"
            />
          </View>

          {settings.reminders.permissionDenied && !settings.reminders.enabled && (
            <View style={[styles.permissionBanner, styles.rowBorder]}>
              <Text style={styles.permissionText}>
                Izin notifikasi ditolak. Aktifkan di pengaturan sistem untuk menggunakan pengingat.
              </Text>
              <TouchableOpacity
                style={styles.permissionButton}
                onPress={() => Linking.openSettings()}
                accessibilityRole="button"
                accessibilityLabel="Buka pengaturan sistem"
              >
                <Text style={styles.permissionButtonText}>
                  Buka pengaturan sistem
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity
            style={[styles.row, styles.rowBorder]}
            onPress={() => setShowTimePicker(true)}
            accessibilityRole="button"
            accessibilityLabel="Pilih waktu pengingat"
          >
            <View style={styles.rowLeft}>
              <Clock size={18} color={colors.textSecondary} />
              <Text style={styles.rowTitle}>Waktu pengingat</Text>
            </View>
            <Text style={styles.rowValue}>{settings.reminders.time}</Text>
          </TouchableOpacity>

          {REMINDER_DAY_OPTIONS.map((opt, idx) => {
            const checked = settings.reminders.daysBefore.includes(opt.value);
            return (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.row,
                  idx < REMINDER_DAY_OPTIONS.length - 1 && styles.rowBorder,
                ]}
                onPress={() => handleToggleDayOffset(opt.value)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked }}
                accessibilityLabel={opt.label}
              >
                <Text style={styles.rowTitle}>{opt.label}</Text>
                <View
                  style={[
                    styles.checkbox,
                    checked && {
                      backgroundColor: colors.accent,
                      borderColor: colors.accent,
                    },
                  ]}
                >
                  {checked && <Check size={14} color={colors.primaryText} />}
                </View>
              </TouchableOpacity>
            );
          })}
          <View style={styles.testNotificationArea}>
            <TouchableOpacity
              style={[styles.permissionButton, testingNotification && styles.disabledButton]}
              onPress={handleTestNotification}
              disabled={testingNotification}
              accessibilityRole="button"
              accessibilityLabel="Test Notifikasi"
            >
              <Text style={styles.permissionButtonText}>
                {testingNotification ? 'Menjadwalkan…' : 'Test Notifikasi'}
              </Text>
            </TouchableOpacity>
            {!!testNotificationFeedback && (
              <Text accessibilityLiveRegion="polite" style={styles.permissionText}>
                {testNotificationFeedback}
              </Text>
            )}
          </View>
        </View>

        {/* ─── DATA ────────────────────────────────────────────────────────── */}
        <Text style={styles.sectionTitle}>Data</Text>
        <View style={styles.section}>
          <TouchableOpacity
            style={[styles.row, styles.rowBorder]}
            onPress={handleExport}
            disabled={busyData}
            accessibilityRole="button"
            accessibilityLabel="Ekspor data"
          >
            <View style={styles.rowLeft}>
              <Upload size={18} color={colors.textSecondary} />
              <Text style={styles.rowTitle}>Ekspor data</Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.row, styles.rowBorder]}
            onPress={handleImportPick}
            disabled={busyData}
            accessibilityRole="button"
            accessibilityLabel="Impor data"
          >
            <View style={styles.rowLeft}>
              <Download size={18} color={colors.textSecondary} />
              <Text style={styles.rowTitle}>Impor data</Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.row}
            onPress={() => {
              setWipeConfirmText('');
              setShowWipeModal(true);
            }}
            disabled={busyData}
            accessibilityRole="button"
            accessibilityLabel="Hapus semua data"
          >
            <View style={styles.rowLeft}>
              <Trash2 size={18} color={colors.danger} />
              <Text style={[styles.rowTitle, { color: colors.danger }]}>
                Hapus semua data
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* ─── TENTANG ─────────────────────────────────────────────────────── */}
        <Text style={styles.sectionTitle}>Tentang</Text>
        <View style={styles.section}>
          <View style={[styles.row, styles.rowBorder]}>
            <Text style={styles.rowTitle}>Packitfy</Text>
            <Text style={styles.rowValue}>Versi {appVersion}</Text>
          </View>
          <TouchableOpacity
            style={styles.row}
            onPress={() => router.push('/privacy')}
            accessibilityRole="button"
            accessibilityLabel="Kebijakan Privasi"
          >
            <View style={styles.rowLeft}>
              <FileText size={18} color={colors.textSecondary} />
              <Text style={styles.rowTitle}>Kebijakan Privasi</Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* ─── Time Picker (Android) ─────────────────────────────────────────── */}
      {showTimePicker && Platform.OS === 'android' && (
        <DateTimePicker
          value={timeStringToDate(settings.reminders.time)}
          mode="time"
          is24Hour
          display="default"
          onChange={handleTimeChange}
        />
      )}

      {/* ─── Time Picker (iOS) ─────────────────────────────────────────────── */}
      {Platform.OS === 'ios' && (
        <Modal
          visible={showTimePicker}
          transparent
          animationType="slide"
          onRequestClose={() => setShowTimePicker(false)}
        >
          <View style={styles.iosPickerOverlay}>
            <View style={styles.iosPickerContainer}>
              <View style={styles.iosPickerHeader}>
                <TouchableOpacity onPress={() => setShowTimePicker(false)}>
                  <Text style={styles.iosPickerDone}>Selesai</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={timeStringToDate(settings.reminders.time)}
                mode="time"
                is24Hour
                display="spinner"
                onChange={handleTimeChange}
                themeVariant={isDark ? 'dark' : 'light'}
                style={styles.iosPicker}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* ─── Edit Profile Modal ────────────────────────────────────────────── */}
      <Modal
        visible={showProfileModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowProfileModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.flexOne}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={() => setShowProfileModal(false)}
          >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>Edit profil</Text>

            <View style={styles.avatarEditorRow}>
              {draftPhotoUri ? (
                <Image
                  source={{ uri: draftPhotoUri }}
                  style={styles.avatarLarge}
                  accessibilityLabel="Pratinjau foto profil"
                />
              ) : (
                <View style={styles.avatarLargePlaceholder}>
                  <User size={28} color={colors.textSecondary} />
                </View>
              )}
              <View style={styles.avatarButtons}>
                <TouchableOpacity
                  style={styles.photoActionBtn}
                  onPress={handlePickPhoto}
                  accessibilityRole="button"
                  accessibilityLabel="Pilih foto profil"
                >
                  <Text style={styles.photoActionText}>Pilih foto</Text>
                </TouchableOpacity>
                {draftPhotoUri && (
                  <TouchableOpacity
                    style={styles.photoActionBtn}
                    onPress={() => setDraftPhotoUri(null)}
                    accessibilityRole="button"
                    accessibilityLabel="Hapus foto profil"
                  >
                    <Text style={[styles.photoActionText, { color: colors.danger }]}>
                      Hapus foto
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <FormField
              label="Nama (opsional)"
              placeholder="Nama Anda"
              value={draftName}
              onChangeText={(text) => {
                setDraftName(text);
                if (text.trim().length <= MAX_PROFILE_NAME_LENGTH) {
                  setProfileError('');
                }
              }}
              error={profileError}
              maxLength={MAX_PROFILE_NAME_LENGTH}
              autoCorrect={false}
              returnKeyType="done"
            />

            <View style={styles.modalActions}>
              <SecondaryButton
                label="Batal"
                onPress={() => setShowProfileModal(false)}
                style={styles.modalBtn}
              />
              <PrimaryButton
                label="Simpan"
                onPress={handleSaveProfile}
                loading={savingProfile}
                style={styles.modalBtn}
              />
            </View>
          </Pressable>
        </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      {/* ─── Confirm Import Modal ──────────────────────────────────────────── */}
      <ConfirmDialog
        visible={pendingBackup !== null}
        title="Timpa data saat ini?"
        message="Semua daftar liburan dan barang yang ada saat ini akan ditimpa oleh file cadangan. Tindakan ini tidak dapat dibatalkan."
        confirmLabel="Impor"
        cancelLabel="Batal"
        onConfirm={handleConfirmImport}
        onCancel={() => setPendingBackup(null)}
        dangerous
      />

      {/* ─── Two-Step Wipe All Data Modal ──────────────────────────────────── */}
      <Modal
        visible={showWipeModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowWipeModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.flexOne}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={() => setShowWipeModal(false)}
          >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>Hapus semua data?</Text>
            <Text style={styles.modalMessage}>
              Semua liburan, barang, profil, dan pengaturan notifikasi akan dihapus permanen. Ketik HAPUS untuk melanjutkan.
            </Text>

            <FormField
              label="Konfirmasi"
              placeholder="Ketik HAPUS"
              value={wipeConfirmText}
              onChangeText={setWipeConfirmText}
              autoCapitalize="characters"
              autoCorrect={false}
            />

            <View style={styles.modalActions}>
              <SecondaryButton
                label="Batal"
                onPress={() => setShowWipeModal(false)}
                style={styles.modalBtn}
              />
              <TouchableOpacity
                style={[
                  styles.dangerConfirmBtn,
                  {
                    backgroundColor: colors.danger,
                    opacity: wipeConfirmText.trim() === 'HAPUS' && !wiping ? 1 : 0.45,
                  },
                ]}
                disabled={wipeConfirmText.trim() !== 'HAPUS' || wiping}
                onPress={handleConfirmWipe}
                accessibilityRole="button"
                accessibilityLabel="Hapus semua data"
              >
                <Text style={[styles.dangerConfirmText, { color: dangerBtnTextColor }]}>
                  Hapus
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenBackground>
  );
}

const makeStyles = (Colors: ThemeColors) =>
  StyleSheet.create({
    flexOne: { flex: 1 },
    scroll: { flex: 1 },
    content: {
      paddingHorizontal: Spacing.lg,
      paddingTop: Spacing.sm,
    },
    sectionTitle: {
      fontFamily: FontFamily.semiBold,
      fontSize: FontSize.xs,
      color: Colors.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
      marginTop: Spacing.xl,
      marginBottom: Spacing.sm,
    },
    section: {
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: Colors.line,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: TouchTarget + 8,
      paddingVertical: Spacing.md,
      gap: Spacing.md,
    },
    rowBorder: {
      borderBottomWidth: 1,
      borderBottomColor: Colors.line,
    },
    rowLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      flex: 1,
    },
    rowTextWrap: {
      flex: 1,
      gap: 2,
    },
    rowTitle: {
      fontFamily: FontFamily.semiBold,
      fontSize: FontSize.base,
      color: Colors.textPrimary,
    },
    rowSubtitle: {
      fontFamily: FontFamily.regular,
      fontSize: FontSize.sm,
      color: Colors.textSecondary,
    },
    rowValue: {
      fontFamily: FontFamily.regular,
      fontSize: FontSize.base,
      color: Colors.textSecondary,
    },
    profileLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      flex: 1,
    },
    profileText: {
      flex: 1,
      gap: 2,
    },
    avatarImage: {
      width: 48,
      height: 48,
      borderRadius: Radius.md,
      backgroundColor: Colors.surface,
    },
    avatarPlaceholder: {
      width: 48,
      height: 48,
      borderRadius: Radius.md,
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkbox: {
      width: 22,
      height: 22,
      borderRadius: 6,
      borderWidth: 1.5,
      borderColor: Colors.textSecondary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    permissionBanner: {
      paddingVertical: Spacing.md,
      gap: Spacing.sm,
    },
    testNotificationArea: {
      paddingVertical: Spacing.md,
      gap: Spacing.sm,
    },
    disabledButton: {
      opacity: 0.6,
    },
    permissionText: {
      fontFamily: FontFamily.regular,
      fontSize: FontSize.sm,
      color: Colors.textSecondary,
      lineHeight: 18,
    },
    permissionButton: {
      alignSelf: 'flex-start',
      minHeight: TouchTarget,
      justifyContent: 'center',
      paddingHorizontal: Spacing.md,
      borderRadius: Radius.md,
      borderWidth: 1,
      borderColor: Colors.line,
      backgroundColor: Colors.surface,
    },
    permissionButtonText: {
      fontFamily: FontFamily.semiBold,
      fontSize: FontSize.sm,
      color: Colors.textPrimary,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.48)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: Spacing.xl,
    },
    modalCard: {
      width: '100%',
      maxWidth: 400,
      backgroundColor: Colors.background,
      borderRadius: Radius.lg,
      borderWidth: 1,
      borderColor: Colors.line,
      padding: Spacing.xl,
    },
    modalTitle: {
      fontFamily: FontFamily.bold,
      fontSize: FontSize.md,
      color: Colors.textPrimary,
      marginBottom: Spacing.md,
    },
    modalMessage: {
      fontFamily: FontFamily.regular,
      fontSize: FontSize.base,
      color: Colors.textSecondary,
      lineHeight: 21,
      marginBottom: Spacing.lg,
    },
    avatarEditorRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.lg,
      marginBottom: Spacing.lg,
    },
    avatarLarge: {
      width: 68,
      height: 68,
      borderRadius: Radius.md,
      backgroundColor: Colors.surface,
    },
    avatarLargePlaceholder: {
      width: 68,
      height: 68,
      borderRadius: Radius.md,
      backgroundColor: Colors.surface,
      borderWidth: 1,
      borderColor: Colors.line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarButtons: {
      flex: 1,
      gap: Spacing.xs,
    },
    photoActionBtn: {
      minHeight: TouchTarget,
      justifyContent: 'center',
    },
    photoActionText: {
      fontFamily: FontFamily.semiBold,
      fontSize: FontSize.base,
      color: Colors.accent,
    },
    modalActions: {
      flexDirection: 'row',
      gap: Spacing.sm,
      marginTop: Spacing.sm,
    },
    modalBtn: {
      flex: 1,
      paddingHorizontal: Spacing.sm,
    },
    dangerConfirmBtn: {
      flex: 1,
      minHeight: TouchTarget,
      borderRadius: Radius.md,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: Spacing.sm,
    },
    dangerConfirmText: {
      fontFamily: FontFamily.semiBold,
      fontSize: FontSize.base,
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
      borderBottomColor: Colors.line,
      alignItems: 'flex-end',
    },
    iosPickerDone: {
      fontFamily: FontFamily.semiBold,
      fontSize: FontSize.base,
      color: Colors.accent,
    },
    iosPicker: {
      height: 220,
    },
  });
