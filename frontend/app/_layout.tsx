import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import 'react-native-reanimated';

import { AppProvider, useApp } from '@/context/AppContext';
import { useColorScheme } from '@/hooks/use-color-scheme';

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const { isLoggedIn, hasOnboarded, hasDailySession } = useApp();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    // 延迟一点执行，确保导航准备就绪
    const timer = setTimeout(() => {
      const inAuthGroup = segments[0] === 'auth';
      const inOnboarding = segments[0] === 'onboarding';
      const inVideoSession = segments[0] === 'video-session';
      const inVideoResult = segments[0] === 'video-result';
      const inSuggestionResult = segments[0] === 'suggestion-result';
      const inGuide = segments[0] === 'guide';

      if (!isLoggedIn) {
        if (!inAuthGroup) {
          router.replace('/auth');
        }
      } else if (!hasOnboarded) {
        if (!inOnboarding) {
          router.replace('/onboarding');
        }
      } else if (!hasDailySession) {
        if (!inVideoSession && !inGuide && !inVideoResult && !inSuggestionResult) {
          router.replace('/guide');
        }
      } else {
        // Logged in, onboarded, and daily session done.
        // If we are in auth, onboarding, or guide, go to tabs
        // Allow video-session to be accessed anytime
        if (inAuthGroup || inOnboarding || inGuide) {
          router.replace('/(tabs)');
        }
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [isLoggedIn, hasOnboarded, hasDailySession, segments]);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="auth" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="guide" options={{ headerShown: false }} />
        <Stack.Screen name="video-session" options={{ headerShown: false }} />
        <Stack.Screen name="video-result" options={{ headerShown: false }} />
        <Stack.Screen name="suggestion-result" options={{ headerShown: false }} />
        <Stack.Screen name="moment-detail" options={{ headerShown: false, presentation: 'card' }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AppProvider>
      <RootLayoutNav />
    </AppProvider>
  );
}
