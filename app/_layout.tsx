import {
  Figtree_400Regular,
  Figtree_500Medium,
  Figtree_700Bold,
  Figtree_800ExtraBold,
} from '@expo-google-fonts/figtree';
import { useFonts } from 'expo-font';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AnimatedSplash from '../components/AnimatedSplash';
import { ThemeProvider, useTheme } from '../theme/ThemeProvider';
import { rescheduleAll } from '../utils/reminders';

SplashScreen.preventAutoHideAsync();

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

function RootContent() {
  const router = useRouter();
  const { colors, isDark, themeLoaded } = useTheme();
  const handledNotificationIdRef = useRef<string | null>(null);
  const [fontsLoaded, fontError] = useFonts({
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_700Bold,
    Figtree_800ExtraBold,
  });
  const [splashFinished, setSplashFinished] = useState(false);

  const isReady = (fontsLoaded || Boolean(fontError)) && themeLoaded;

  useEffect(() => {
    if (!isReady || Platform.OS === 'web') return;

    rescheduleAll(true);

    const openTripFromResponse = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const notifId = response.notification.request.identifier;
      if (handledNotificationIdRef.current === notifId) return;
      const tripId = response.notification.request.content.data?.tripId;
      if (typeof tripId === 'string' && tripId.trim().length > 0) {
        handledNotificationIdRef.current = notifId;
        router.push(`/trip/${tripId}/items`);
      }
    };

    Notifications.getLastNotificationResponseAsync()
      .then(openTripFromResponse)
      .catch(() => {});

    const subscription = Notifications.addNotificationResponseReceivedListener(
      openTripFromResponse
    );

    return () => {
      subscription.remove();
    };
  }, [isReady, router]);

  const handleHideNativeSplash = useCallback(() => {
    SplashScreen.hideAsync().catch(() => {
      // Ignore if native splash was already hidden
    });
  }, []);

  const handleSplashFinish = useCallback(() => {
    setSplashFinished(true);
  }, []);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {isReady && (
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="privacy" />
          <Stack.Screen name="trip/create" />
          <Stack.Screen name="trip/[id]/edit" />
          <Stack.Screen name="trip/[id]/items/index" />
          <Stack.Screen name="trip/[id]/items/add" />
          <Stack.Screen name="trip/[id]/items/[itemId]" />
        </Stack>
      )}

      {!splashFinished && themeLoaded && (
        <AnimatedSplash
          isReady={isReady}
          onReadyToHideNativeSplash={handleHideNativeSplash}
          onFinish={handleSplashFinish}
        />
      )}
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <RootContent />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
