import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { useColors } from '@/constants/theme';

export default function RootLayout() {
  const dark = useColorScheme() === 'dark';
  const c = useColors();
  const base = dark ? DarkTheme : DefaultTheme;
  const theme = { ...base, colors: { ...base.colors, background: c.background, card: c.background, text: c.text, primary: c.tint, border: c.border } };
  return (
    <ThemeProvider value={theme}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerBackTitle: '返回', title: 'Hamilton Local', headerTintColor: c.tint, headerTitleStyle: { color: c.text }, headerShadowVisible: false, contentStyle: { backgroundColor: c.background } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="events/[id]" options={{ title: '活动' }} />
        <Stack.Screen name="food/[id]" options={{ title: '屯里食堂' }} />
        <Stack.Screen name="talk/[id]" options={{ title: '屯里二三事' }} />
        <Stack.Screen name="places/[id]" options={{ title: '日常好去处' }} />
      </Stack>
    </ThemeProvider>
  );
}
