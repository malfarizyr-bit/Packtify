import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import ScreenBackground from '../../../../components/ScreenBackground';
import ScreenHeader from '../../../../components/ScreenHeader';
import FormField from '../../../../components/FormField';
import ItemPhotoPicker from '../../../../components/ItemPhotoPicker';
import PrimaryButton from '../../../../components/PrimaryButton';
import SecondaryButton from '../../../../components/SecondaryButton';
import { getTripById, createItem, generateId, getCustomCategories, createCustomCategory } from '../../../../store/storage';
import { saveItemImage } from '../../../../utils/itemImage';
import { rescheduleTripReminders } from '../../../../utils/reminders';
import { Trip, Item, Category, BuiltInCategory, CATEGORIES, CATEGORY_SUGGESTIONS } from '../../../../store/types';
import {
  FontFamily,
  FontSize,
  Radius,
  Spacing,
  ThemeColors,
  TouchTarget,
} from '../../../../theme/tokens';
import { useTheme } from '../../../../theme/ThemeProvider';

export default function AddItemScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { id } = useLocalSearchParams<{ id: string }>();

  const [trip, setTrip] = useState<Trip | null>(null);
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [imageUri, setImageUri] = useState<string | undefined>(undefined);
  const [quantity, setQuantity] = useState(1);
  const [category, setCategory] = useState<Category>('Pakaian');
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryError, setNewCategoryError] = useState('');
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [nameError, setNameError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!id) return;
    Promise.all([getTripById(id), getCustomCategories()]).then(([loadedTrip, categories]) => {
      setTrip(loadedTrip);
      setCustomCategories(categories);
    });
  }, [id]);

  const suggestions = CATEGORIES.includes(category as BuiltInCategory)
    ? CATEGORY_SUGGESTIONS[category as BuiltInCategory]
    : [];

  const handleSaveCustomCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) {
      setNewCategoryError('Nama kategori tidak boleh kosong');
      return;
    }
    const allCategories = [...CATEGORIES, ...customCategories];
    if (allCategories.some((saved) => saved.toLocaleLowerCase() === trimmed.toLocaleLowerCase())) {
      setNewCategoryError('Kategori sudah ada');
      return;
    }
    const updatedCategories = await createCustomCategory(trimmed);
    setCustomCategories(updatedCategories);
    setCategory(trimmed);
    setNewCategoryName('');
    setNewCategoryError('');
    setShowNewCategory(false);
    setShowCategoryPicker(false);
  };

  const decrement = () => setQuantity((q) => Math.max(1, q - 1));
  const increment = () => setQuantity((q) => Math.min(99, q + 1));

  const validate = (): boolean => {
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError('Nama barang tidak boleh kosong');
      return false;
    }
    if (trimmed.length > 60) {
      setNameError('Nama maksimal 60 karakter');
      return false;
    }
    setNameError('');
    return true;
  };

  const handleSave = async () => {
    if (!validate() || !id) return;
    setLoading(true);
    try {
      const itemId = generateId();
      let storedImageUri: string | undefined;
      if (imageUri) {
        storedImageUri = await saveItemImage(imageUri, itemId);
      }

      const item: Item = {
        id: itemId,
        tripId: id,
        name: name.trim(),
        quantity,
        category,
        packed: false,
        notes: notes.trim(),
        ...(storedImageUri ? { imageUri: storedImageUri } : {}),
      };
      await createItem(item);
      rescheduleTripReminders(id);
      router.back();
    } catch {
      Alert.alert('Gagal menyimpan barang', 'Terjadi kesalahan saat menyimpan data atau foto barang.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenBackground>
      <ScreenHeader
        title="Tambah barang"
        subtitle={trip?.name ?? ''}
        showBack
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + 180 },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {/* Kategori */}
          <View style={styles.fieldWrapper}>
            <Text style={styles.fieldLabel}>Kategori</Text>
            <TouchableOpacity
              style={styles.selectBox}
              onPress={() => setShowCategoryPicker(true)}
              accessibilityRole="button"
              accessibilityLabel="Pilih kategori"
            >
              <Text style={styles.selectText}>{category}</Text>
              <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {suggestions.length > 0 && (
            <View style={styles.suggestionsBlock}>
              <Text style={styles.fieldLabel}>Pilihan barang {category}</Text>
              <View style={styles.suggestionsList}>
                {suggestions.map((suggestion) => (
                  <TouchableOpacity
                    key={suggestion}
                    style={[styles.suggestionOption, name === suggestion && styles.suggestionSelected]}
                    onPress={() => {
                      setName(suggestion);
                      setNameError('');
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Pilih ${suggestion}`}
                  >
                    <Text style={styles.suggestionText}>{suggestion}</Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity
                  style={styles.suggestionOption}
                  onPress={() => {
                    setName('');
                    setNameError('');
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Tambah barang lain secara manual"
                >
                  <Text style={styles.suggestionText}>Barang lain</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Nama barang */}
          <FormField
            label="Nama barang"
            placeholder="Sikat gigi"
            value={name}
            onChangeText={(t) => {
              setName(t);
              if (t.trim()) setNameError('');
            }}
            error={nameError}
            maxLength={60}
            returnKeyType="done"
            autoCorrect={false}
          />

          <FormField
            label="Catatan barang (opsional)"
            placeholder="Contoh: simpan di tas kabin"
            value={notes}
            onChangeText={setNotes}
            multiline
            maxLength={500}
          />

          <ItemPhotoPicker
            imageUri={imageUri}
            onChange={setImageUri}
          />

          {/* Jumlah */}
          <View style={styles.fieldWrapper}>
            <Text style={styles.fieldLabel}>Jumlah</Text>
            <View style={styles.quantityRow}>
              <TouchableOpacity
                style={[styles.qtyBtn, quantity <= 1 && styles.qtyBtnDisabled]}
                onPress={decrement}
                disabled={quantity <= 1}
                accessibilityLabel="Kurangi jumlah"
                accessibilityRole="button"
              >
                <Ionicons
                  name="remove"
                  size={20}
                  color={quantity <= 1 ? colors.textSecondary : colors.textPrimary}
                />
              </TouchableOpacity>
              <Text style={styles.qtyValue}>{quantity}</Text>
              <TouchableOpacity
                style={[styles.qtyBtn, quantity >= 99 && styles.qtyBtnDisabled]}
                onPress={increment}
                disabled={quantity >= 99}
                accessibilityLabel="Tambah jumlah"
                accessibilityRole="button"
              >
                <Ionicons
                  name="add"
                  size={20}
                  color={quantity >= 99 ? colors.textSecondary : colors.textPrimary}
                />
              </TouchableOpacity>
            </View>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>

      {/* Bottom buttons */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + Spacing.md }]}>
        <PrimaryButton label="Simpan barang" onPress={handleSave} loading={loading} />
        <SecondaryButton label="Batal" onPress={() => router.back()} />
      </View>

      {/* Category picker modal */}
      <Modal
        visible={showCategoryPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCategoryPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowCategoryPicker(false)}
            accessibilityLabel="Tutup pilihan kategori"
          />
          <View style={[styles.pickerSheet, { paddingBottom: insets.bottom + Spacing.xl }]}>
            <Text style={styles.pickerTitle}>Kategori</Text>
            <ScrollView style={styles.categoryList}>
              {[...CATEGORIES, ...customCategories].map((c) => (
                <TouchableOpacity
                  key={c}
                  style={styles.pickerOption}
                  onPress={() => { setCategory(c); setShowCategoryPicker(false); }}
                >
                  <Text style={[
                    styles.pickerOptionText,
                    category === c && styles.pickerSelected,
                  ]}>
                    {c}
                  </Text>
                  {category === c && (
                    <Ionicons name="checkmark" size={18} color={colors.green} />
                  )}
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={styles.pickerOption}
                onPress={() => {
                  setShowCategoryPicker(false);
                  setShowNewCategory(true);
                  setNewCategoryError('');
                }}
                accessibilityRole="button"
              >
                <Text style={styles.addCategoryText}>+ Tambah kategori baru</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showNewCategory}
        transparent
        animationType="fade"
        onRequestClose={() => setShowNewCategory(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowNewCategory(false)}>
          <Pressable style={styles.newCategoryDialog} onPress={(event) => event.stopPropagation()}>
            <Text style={styles.pickerTitle}>Tambah kategori baru</Text>
            <FormField
              label="Nama kategori"
              placeholder="Contoh: Perlengkapan bayi"
              value={newCategoryName}
              onChangeText={(value) => {
                setNewCategoryName(value);
                if (value.trim()) setNewCategoryError('');
              }}
              error={newCategoryError}
              maxLength={30}
              autoCorrect={false}
              returnKeyType="done"
            />
            <View style={styles.newCategoryActions}>
              <SecondaryButton
                label="Batal"
                onPress={() => setShowNewCategory(false)}
                style={styles.actionButton}
              />
              <PrimaryButton
                label="Simpan kategori"
                onPress={handleSaveCustomCategory}
                style={styles.actionButton}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenBackground>
  );
}

const makeStyles = (Colors: ThemeColors) => StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md },
  fieldWrapper: { marginBottom: Spacing.lg },
  suggestionsBlock: { marginBottom: Spacing.lg },
  suggestionsList: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  suggestionOption: {
    minHeight: TouchTarget,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.textPrimary,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  suggestionSelected: {
    borderColor: Colors.accent,
    backgroundColor: Colors.card,
  },
  suggestionText: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
  },
  addCategoryText: {
    fontFamily: FontFamily.semiBold,
    fontSize: FontSize.base,
    color: Colors.accent,
  },
  newCategoryDialog: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: Colors.background,
    borderRadius: Radius.md,
    padding: Spacing.lg,
  },
  newCategoryActions: { flexDirection: 'row', gap: Spacing.sm },
  actionButton: { flex: 1, paddingHorizontal: Spacing.sm },
  fieldLabel: {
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
  selectText: {
    fontFamily: FontFamily.regular,
    fontSize: FontSize.base,
    color: Colors.textPrimary,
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
  categoryList: { maxHeight: 420 },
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
});
