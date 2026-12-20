import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { useColors } from '@/constants/theme';
import { LangProvider, useLang } from '@/lib/i18n';
import { useWeeklyEventsReminder } from '@/lib/weekly-reminder';

export default function RootLayout() {
  return <LangProvider><RootStack /></LangProvider>;
}

function RootStack() {
  const { t, lang } = useLang();
  useWeeklyEventsReminder(lang);
  const dark = useColorScheme() === 'dark';
  const c = useColors();
  const base = dark ? DarkTheme : DefaultTheme;
  const theme = { ...base, colors: { ...base.colors, background: c.background, card: c.background, text: c.text, primary: c.tint, border: c.border } };
  return (
    <ThemeProvider value={theme}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerBackTitle: t('返回', 'Back'), title: 'Hamilton Local', headerTintColor: c.tint, headerTitleStyle: { color: c.text }, headerShadowVisible: false, contentStyle: { backgroundColor: c.background } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="events/[id]" options={{ title: t('活动', 'Event') }} />
        <Stack.Screen name="food/[id]" options={{ title: t('屯里食堂', 'Tron Eats') }} />
        <Stack.Screen name="talk/[id]" options={{ title: t('屯里二三事', 'Tron Talk') }} />
        <Stack.Screen name="places/[id]" options={{ title: t('日常好去处', 'Everyday outings') }} />
      </Stack>
    </ThemeProvider>
  );
}
