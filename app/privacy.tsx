import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ScreenBackground from '../components/ScreenBackground';
import ScreenHeader from '../components/ScreenHeader';
import { FontFamily, FontSize, Radius, Spacing, ThemeColors } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';

interface PolicySection {
  title: string;
  body: string;
}

const POLICY_SECTIONS: PolicySection[] = [
  {
    title: '1. Penyimpanan Data Lokal',
    body: 'Packitfy bekerja sepenuhnya secara offline di perangkat Anda. Seluruh data liburan, daftar barang, foto barang, profil lokal (nama dan foto), serta pengaturan aplikasi disimpan di penyimpanan lokal perangkat (AsyncStorage dan direktori dokumen aplikasi). Packitfy tidak mengirim, mengunggah, atau membagikan data Anda ke server mana pun.',
  },
  {
    title: '2. Profil Lokal (Mode Tamu)',
    body: 'Aplikasi tidak memerlukan akun atau proses login. Pengisian nama dan foto profil bersifat opsional dan hanya digunakan untuk personalisasi tampilan di perangkat Anda.',
  },
  {
    title: '3. Penggunaan Izin Perangkat',
    body: 'Packitfy hanya meminta izin perangkat secara kontekstual saat Anda menggunakan fitur terkait:\n• Kamera & Galeri: digunakan saat Anda memilih atau mengambil foto profil maupun foto barang bawaan.\n• Notifikasi: digunakan untuk menjadwalkan pengingat packing lokal di perangkat jika Anda mengaktifkannya di Pengaturan.',
  },
  {
    title: '4. Cadangan, Ekspor, dan Penghapusan Data',
    body: 'Anda memiliki kendali penuh atas data Anda:\n• Ekspor Data: membuat file JSON berisi data liburan dan barang untuk Anda simpan atau bagikan sendiri.\n• Impor Data: memulihkan data liburan dan barang dari file cadangan JSON yang Anda pilih.\n• Hapus Semua Data: menghapus seluruh data liburan, barang, foto tersimpan, profil, serta membatalkan seluruh pengingat terjadwal secara permanen dari perangkat.',
  },
  {
    title: '5. Analitik dan Pihak Ketiga',
    body: 'Packitfy tidak menggunakan layanan analitik, pelacakan iklan, atau SDK pihak ketiga untuk mengumpulkan data penggunaan Anda.',
  },
];

export default function PrivacyPolicyScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <ScreenBackground>
      <ScreenHeader title="Kebijakan Privasi" showBack />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + Spacing.xxl },
        ]}
      >
        <View style={styles.introCard}>
          <Text style={styles.introTitle}>Privasi Anda di Packitfy</Text>
          <Text style={styles.introText}>
            Packitfy dirancang sebagai aplikasi daftar bawaan lokal tanpa akun dan tanpa server.
          </Text>
        </View>

        {POLICY_SECTIONS.map((section) => (
          <View key={section.title} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <Text style={styles.sectionBody}>{section.body}</Text>
          </View>
        ))}
      </ScrollView>
    </ScreenBackground>
  );
}

const makeStyles = (Colors: ThemeColors) =>
  StyleSheet.create({
    scroll: { flex: 1 },
    content: {
      paddingHorizontal: Spacing.lg,
      paddingTop: Spacing.md,
      gap: Spacing.lg,
    },
    introCard: {
      backgroundColor: Colors.surface,
      borderRadius: Radius.md,
      borderWidth: 1,
      borderColor: Colors.line,
      padding: Spacing.lg,
      gap: Spacing.xs,
    },
    introTitle: {
      fontFamily: FontFamily.bold,
      fontSize: FontSize.md,
      color: Colors.textPrimary,
    },
    introText: {
      fontFamily: FontFamily.regular,
      fontSize: FontSize.base,
      color: Colors.textSecondary,
      lineHeight: 22,
    },
    section: {
      gap: Spacing.xs,
    },
    sectionTitle: {
      fontFamily: FontFamily.bold,
      fontSize: FontSize.base,
      color: Colors.textPrimary,
    },
    sectionBody: {
      fontFamily: FontFamily.regular,
      fontSize: FontSize.base,
      color: Colors.textSecondary,
      lineHeight: 22,
    },
  });
