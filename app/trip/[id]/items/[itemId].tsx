import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Pencil } from 'lucide-react-native';
import ScreenBackground from '../../../../components/ScreenBackground';
import ScreenHeader from '../../../../components/ScreenHeader';
import Card from '../../../../components/Card';
import StatusBadge from '../../../../components/StatusBadge';
import PrimaryButton from '../../../../components/PrimaryButton';
import SecondaryButton from '../../../../components/SecondaryButton';
import DangerButton from '../../../../components/DangerButton';
import ConfirmDialog from '../../../../components/ConfirmDialog';
import FormField from '../../../../components/FormField';
import ItemPhotoPicker from '../../../../components/ItemPhotoPicker';
import { getTripById, getItemById, updateItem, deleteItem } from '../../../../store/storage';
import { rescheduleTripReminders } from '../../../../utils/reminders';
import {
  deleteItemImageFile,
  itemImageExists,
  saveItemImage,
} from '../../../../utils/itemImage';
import { Trip, Item } from '../../../../store/types';
import {
  FontFamily,
  FontSize,
  Spacing,
  Radius,
  ThemeColors,
  TouchTarget,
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
  const [imageLoadFailed, setImageLoadFailed] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [loading, setLoading] = useState(false);

  // Edit modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftNotes, setDraftNotes] = useState('');
  const [draftQuantity, setDraftQuantity] = useState(1);
  const [draftImageUri, setDraftImageUri] = useState<string | undefined>(undefined);
  const [draftNameError, setDraftNameError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const loadData = useCallback(async () => {
    if (!id || !itemId) return;
    const [t, i] = await Promise.all([
      getTripById(id),
      getItemById(itemId),
    ]);
    setTrip(t);
    setItem(i);
    setImageLoadFailed(false);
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
    try {
      await updateItem(updated);
      rescheduleTripReminders(updated.tripId);
    } catch {
      setItem(item);
      Alert.alert('Gagal memperbarui', 'Tidak dapat menyimpan status barang.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!itemId) return;
    try {
      await deleteItem(itemId);
      if (id) rescheduleTripReminders(id);
      setShowDeleteDialog(false);
      router.back();
    } catch {
      Alert.alert('Gagal menghapus', 'Tidak dapat menghapus barang. Silakan coba lagi.');
    }
  };

  const openEditModal = () => {
    if (!item) return;
    setDraftName(item.name);
    setDraftNotes(item.notes ?? '');
    setDraftQuantity(item.quantity);
    setDraftImageUri(item.imageUri);
    setDraftNameError('');
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (!item || savingEdit) return;
    const trimmed = draftName.trim();
    if (!trimmed) {
      setDraftNameError('Nama barang tidak boleh kosong');
      return;
    }
    if (trimmed.length > 60) {
      setDraftNameError('Nama maksimal 60 karakter');
      return;
    }

    setSavingEdit(true);
    try {
      let nextImageUri = item.imageUri;
      const previousUri = item.imageUri;

      if (!draftImageUri) {
        if (previousUri) {
          deleteItemImageFile(previousUri);
        }
        nextImageUri = undefined;
      } else if (draftImageUri !== previousUri) {
        nextImageUri = await saveItemImage(draftImageUri, item.id);
        if (previousUri) {
          deleteItemImageFile(previousUri);
        }
      }

      const updated: Item = {
        ...item,
        name: trimmed,
        notes: draftNotes.trim(),
        quantity: draftQuantity,
        imageUri: nextImageUri,
      };

      await updateItem(updated);
      rescheduleTripReminders(updated.tripId);
      setItem(updated);
      setImageLoadFailed(false);
      setShowEditModal(false);
    } catch {
      Alert.alert('Gagal menyimpan', 'Terjadi kesalahan saat memperbarui barang.');
    } finally {
      setSavingEdit(false);
    }
  };

  if (!item || !trip) return null;

  const canShowImage =
    Boolean(item.imageUri) &&
    !imageLoadFailed &&
    itemImageExists(item.imageUri);

  return (
    <ScreenBackground>
      <ScreenHeader
        title="Detail barang"
        subtitle={trip.name}
        showBack
        rightElement={
          <TouchableOpacity
            style={styles.editIconBtn}
            onPress={openEditModal}
            accessibilityRole="button"
            accessibilityLabel="Edit barang"
            hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
          >
            <Pencil size={20} color={colors.textPrimary} />
          </TouchableOpacity>
        }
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
          {canShowImage && item.imageUri ? (
            <Image
              source={{ uri: item.imageUri }}
              style={styles.itemImage}
              resizeMode="cover"
              onError={() => setImageLoadFailed(true)}
              accessibilityLabel={`Foto ${item.name}`}
            />
          ) : null}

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

      {/* Edit item modal */}
      <Modal
        visible={showEditModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowEditModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowEditModal(false)}
            accessibilityLabel="Tutup edit barang"
          />
          <View style={[styles.editSheet, { paddingBottom: insets.bottom + Spacing.lg }]}>
            <Text style={styles.editTitle}>Edit barang</Text>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <FormField
                label="Nama barang"
                placeholder="Nama barang"
                value={draftName}
                onChangeText={(t) => {
                  setDraftName(t);
                  if (t.trim()) setDraftNameError('');
                }}
                error={draftNameError}
                maxLength={60}
                autoCorrect={false}
                returnKeyType="done"
              />

              <FormField
                label="Catatan barang (opsional)"
                placeholder="Contoh: simpan di tas kabin"
                value={draftNotes}
                onChangeText={setDraftNotes}
                multiline
                maxLength={500}
              />

              <ItemPhotoPicker
                imageUri={draftImageUri}
                onChange={setDraftImageUri}
              />

              <View style={styles.qtyField}>
                <Text style={styles.qtyLabel}>Jumlah</Text>
                <View style={styles.quantityRow}>
                  <TouchableOpacity
                    style={[styles.qtyBtn, draftQuantity <= 1 && styles.qtyBtnDisabled]}
                    onPress={() => setDraftQuantity((q) => Math.max(1, q - 1))}
                    disabled={draftQuantity <= 1}
                    accessibilityLabel="Kurangi jumlah"
                    accessibilityRole="button"
                  >
                    <Ionicons
                      name="remove"
                      size={20}
                      color={draftQuantity <= 1 ? colors.textSecondary : colors.textPrimary}
                    />
                  </TouchableOpacity>
                  <Text style={styles.qtyValue}>{draftQuantity}</Text>
                  <TouchableOpacity
                    style={[styles.qtyBtn, draftQuantity >= 99 && styles.qtyBtnDisabled]}
                    onPress={() => setDraftQuantity((q) => Math.min(99, q + 1))}
                    disabled={draftQuantity >= 99}
                    accessibilityLabel="Tambah jumlah"
                    accessibilityRole="button"
                  >
                    <Ionicons
                      name="add"
                      size={20}
                      color={draftQuantity >= 99 ? colors.textSecondary : colors.textPrimary}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>

            <View style={styles.editActions}>
              <SecondaryButton
                label="Batal"
                onPress={() => setShowEditModal(false)}
                style={styles.editActionBtn}
              />
              <PrimaryButton
                label="Simpan"
                onPress={handleSaveEdit}
                loading={savingEdit}
                style={styles.editActionBtn}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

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

const makeStyles = (Colors: ThemeColors) =>
  StyleSheet.create({
    scroll: { flex: 1 },
    content: {
      paddingHorizontal: Spacing.lg,
      paddingTop: Spacing.md,
    },
    editIconBtn: {
      width: TouchTarget,
      height: TouchTarget,
      alignItems: 'center',
      justifyContent: 'center',
    },
    detailCard: {
      gap: 0,
    },
    itemImage: {
      width: '100%',
      height: 220,
      borderRadius: Radius.md,
      borderWidth: 1,
      borderColor: Colors.line,
      backgroundColor: Colors.background,
      marginBottom: Spacing.md,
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
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.48)',
      justifyContent: 'flex-end',
    },
    editSheet: {
      maxHeight: '88%',
      backgroundColor: Colors.background,
      borderTopLeftRadius: Radius.lg,
      borderTopRightRadius: Radius.lg,
      borderTopWidth: 1,
      borderColor: Colors.line,
      paddingHorizontal: Spacing.lg,
      paddingTop: Spacing.xl,
    },
    editTitle: {
      fontFamily: FontFamily.bold,
      fontSize: FontSize.md,
      color: Colors.textPrimary,
      marginBottom: Spacing.md,
    },
    qtyField: {
      marginBottom: Spacing.lg,
    },
    qtyLabel: {
      fontFamily: FontFamily.semiBold,
      fontSize: FontSize.sm,
      color: Colors.textPrimary,
      marginBottom: Spacing.sm,
    },
    quantityRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: Colors.background,
      borderRadius: Radius.md,
      borderWidth: 1,
      borderColor: Colors.borderDefault,
      overflow: 'hidden',
    },
    qtyBtn: {
      width: TouchTarget + 4,
      height: TouchTarget + 4,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: Colors.card,
    },
    qtyBtnDisabled: {
      opacity: 0.5,
    },
    qtyValue: {
      flex: 1,
      textAlign: 'center',
      fontFamily: FontFamily.semiBold,
      fontSize: FontSize.md,
      color: Colors.textPrimary,
    },
    editActions: {
      flexDirection: 'row',
      gap: Spacing.sm,
      paddingTop: Spacing.md,
      borderTopWidth: 1,
      borderTopColor: Colors.line,
    },
    editActionBtn: {
      flex: 1,
      paddingHorizontal: Spacing.sm,
    },
  });
