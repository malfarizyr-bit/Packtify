import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, Image as ImageIcon, RefreshCw, Trash2 } from 'lucide-react-native';
import {
  FontFamily,
  FontSize,
  Radius,
  Spacing,
  ThemeColors,
  TouchTarget,
} from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { itemImageExists } from '../utils/itemImage';

interface ItemPhotoPickerProps {
  label?: string;
  imageUri?: string;
  onChange: (uri: string | undefined) => void;
}

export default function ItemPhotoPicker({
  label = 'Foto barang (opsional)',
  imageUri,
  onChange,
}: ItemPhotoPickerProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const [showSourceModal, setShowSourceModal] = useState(false);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    if (!imageUri) {
      setImageError(false);
      return;
    }
    setImageError(!itemImageExists(imageUri));
  }, [imageUri]);

  const showPermissionAlert = (title: string, message: string) => {
    Alert.alert(title, message, [
      { text: 'Tutup', style: 'cancel' },
      ...(Platform.OS !== 'web'
        ? [{ text: 'Buka Pengaturan', onPress: () => Linking.openSettings() }]
        : []),
    ]);
  };

  const handlePickFromCamera = async () => {
    setShowSourceModal(false);
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        showPermissionAlert(
          'Izin kamera diperlukan',
          'Aktifkan izin kamera di pengaturan perangkat untuk mengambil foto barang.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.9,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setImageError(false);
        onChange(result.assets[0].uri);
      }
    } catch {
      Alert.alert('Gagal membuka kamera', 'Silakan coba lagi.');
    }
  };

  const handlePickFromGallery = async () => {
    setShowSourceModal(false);
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showPermissionAlert(
          'Izin galeri diperlukan',
          'Aktifkan izin foto di pengaturan perangkat untuk memilih foto barang.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.9,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setImageError(false);
        onChange(result.assets[0].uri);
      }
    } catch {
      Alert.alert('Gagal memilih foto', 'Silakan coba lagi.');
    }
  };

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>

      {imageUri ? (
        <View style={styles.previewCard}>
          {imageError ? (
            <View style={styles.missingBox}>
              <ImageIcon size={24} color={colors.textSecondary} />
              <Text style={styles.missingText}>
                File foto tidak ditemukan di perangkat ini
              </Text>
            </View>
          ) : (
            <Image
              source={{ uri: imageUri }}
              style={styles.previewImage}
              resizeMode="cover"
              onError={() => setImageError(true)}
              accessibilityLabel="Pratinjau foto barang"
            />
          )}

          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => setShowSourceModal(true)}
              accessibilityRole="button"
              accessibilityLabel="Ganti foto barang"
            >
              <RefreshCw size={16} color={colors.textPrimary} />
              <Text style={styles.actionText}>Ganti Foto</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, styles.removeBtn]}
              onPress={() => onChange(undefined)}
              accessibilityRole="button"
              accessibilityLabel="Hapus foto barang"
            >
              <Trash2 size={16} color={colors.danger} />
              <Text style={[styles.actionText, { color: colors.danger }]}>
                Hapus Foto
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity
          style={styles.uploadBox}
          onPress={() => setShowSourceModal(true)}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Tambah foto barang"
        >
          <Camera size={24} color={colors.textSecondary} />
          <Text style={styles.uploadTitle}>Tambah foto barang</Text>
          <Text style={styles.uploadSubtitle}>Kamera atau galeri</Text>
        </TouchableOpacity>
      )}

      <Modal
        visible={showSourceModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSourceModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowSourceModal(false)}
            accessibilityLabel="Tutup pilihan sumber foto"
          />
          <View style={[styles.sheet, { paddingBottom: insets.bottom + Spacing.xl }]}>
            <Text style={styles.sheetTitle}>Pilih sumber foto</Text>

            <TouchableOpacity
              style={[styles.sheetOption, styles.sheetOptionBorder]}
              onPress={handlePickFromCamera}
              accessibilityRole="button"
              accessibilityLabel="Ambil Foto dari Kamera"
            >
              <Camera size={20} color={colors.textPrimary} />
              <Text style={styles.sheetOptionText}>Ambil Foto (Kamera)</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.sheetOption, styles.sheetOptionBorder]}
              onPress={handlePickFromGallery}
              accessibilityRole="button"
              accessibilityLabel="Pilih Foto dari Galeri"
            >
              <ImageIcon size={20} color={colors.textPrimary} />
              <Text style={styles.sheetOptionText}>Pilih dari Galeri</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sheetCancel}
              onPress={() => setShowSourceModal(false)}
              accessibilityRole="button"
              accessibilityLabel="Batal"
            >
              <Text style={styles.sheetCancelText}>Batal</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const makeStyles = (Colors: ThemeColors) =>
  StyleSheet.create({
    wrapper: {
      marginBottom: Spacing.lg,
    },
    label: {
      fontFamily: FontFamily.semiBold,
      fontSize: FontSize.sm,
      color: Colors.textPrimary,
      marginBottom: Spacing.sm,
    },
    uploadBox: {
      minHeight: 112,
      backgroundColor: Colors.surface,
      borderRadius: Radius.md,
      borderWidth: 1,
      borderColor: Colors.line,
      alignItems: 'center',
      justifyContent: 'center',
      padding: Spacing.lg,
      gap: Spacing.xs,
    },
    uploadTitle: {
      fontFamily: FontFamily.semiBold,
      fontSize: FontSize.base,
      color: Colors.textPrimary,
      marginTop: Spacing.xs,
    },
    uploadSubtitle: {
      fontFamily: FontFamily.regular,
      fontSize: FontSize.sm,
      color: Colors.textSecondary,
    },
    previewCard: {
      backgroundColor: Colors.surface,
      borderRadius: Radius.md,
      borderWidth: 1,
      borderColor: Colors.line,
      padding: Spacing.md,
      gap: Spacing.md,
    },
    previewImage: {
      width: '100%',
      height: 180,
      borderRadius: Radius.md,
      backgroundColor: Colors.background,
    },
    missingBox: {
      height: 120,
      borderRadius: Radius.md,
      backgroundColor: Colors.background,
      borderWidth: 1,
      borderColor: Colors.line,
      alignItems: 'center',
      justifyContent: 'center',
      padding: Spacing.md,
      gap: Spacing.sm,
    },
    missingText: {
      fontFamily: FontFamily.regular,
      fontSize: FontSize.sm,
      color: Colors.textSecondary,
      textAlign: 'center',
    },
    actionsRow: {
      flexDirection: 'row',
      gap: Spacing.sm,
    },
    actionBtn: {
      flex: 1,
      minHeight: TouchTarget,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.xs,
      borderRadius: Radius.md,
      borderWidth: 1,
      borderColor: Colors.line,
      backgroundColor: Colors.background,
      paddingHorizontal: Spacing.md,
    },
    removeBtn: {
      borderColor: Colors.danger,
    },
    actionText: {
      fontFamily: FontFamily.semiBold,
      fontSize: FontSize.sm,
      color: Colors.textPrimary,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.4)',
      justifyContent: 'flex-end',
    },
    sheet: {
      backgroundColor: Colors.background,
      borderTopLeftRadius: Radius.lg,
      borderTopRightRadius: Radius.lg,
      borderTopWidth: 1,
      borderColor: Colors.line,
      padding: Spacing.xl,
      gap: Spacing.xs,
    },
    sheetTitle: {
      fontFamily: FontFamily.bold,
      fontSize: FontSize.md,
      color: Colors.textPrimary,
      marginBottom: Spacing.sm,
    },
    sheetOption: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      minHeight: TouchTarget + 4,
      paddingVertical: Spacing.sm,
    },
    sheetOptionBorder: {
      borderBottomWidth: 1,
      borderBottomColor: Colors.line,
    },
    sheetOptionText: {
      fontFamily: FontFamily.regular,
      fontSize: FontSize.base,
      color: Colors.textPrimary,
    },
    sheetCancel: {
      minHeight: TouchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: Spacing.sm,
    },
    sheetCancelText: {
      fontFamily: FontFamily.semiBold,
      fontSize: FontSize.base,
      color: Colors.textSecondary,
    },
  });
