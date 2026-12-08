import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
export default function RootLayout() {
    return <ThemeProvider value={useColorScheme() === 'dark' ? DarkTheme : DefaultTheme}><StatusBar style="auto"/><Stack screenOptions={{ headerBackTitle: '返回', title: 'Hamilton Local' }}><Stack.Screen name="(tabs)" options={{ headerShown: false }}/><Stack.Screen name="events/[id]" options={{ title: '本周活动' }}/><Stack.Screen name="food/[id]" options={{ title: '屯里食堂' }}/><Stack.Screen name="talk/[id]" options={{ title: '屯里二三事' }}/></Stack></ThemeProvider>;
}
