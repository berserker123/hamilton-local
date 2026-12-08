import { type PropsWithChildren } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, type Href } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useColors } from '@/constants/theme';
export async function openExternal(href: string) {
    try {
        const url = new URL(href, 'https://hamiltonlocal.nz');
        if (!['https:', 'http:'].includes(url.protocol))
            return;
        await WebBrowser.openBrowserAsync(url.href);
    }
    catch {
        Alert.alert('链接暂时无法打开', '请稍后重试。');
    }
}
export function Page({ title, children }: PropsWithChildren<{
    title: string;
}>) {
    const c = useColors();
    return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.background }}><ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 14 }}><Text accessibilityRole="header" style={{ fontSize: 26, fontWeight: '700', color: c.text }}>{title}</Text>{children}</ScrollView></SafeAreaView>;
}
export function Copy({ children }: PropsWithChildren) { const c = useColors(); return <Text selectable style={{ color: c.text, fontSize: 16, lineHeight: 26 }}>{children}</Text>; }
export function Row({ title, subtitle, href }: {
    title: string;
    subtitle?: string;
    href: Href;
}) {
    const c = useColors();
    return <Link href={href} asChild><Pressable accessibilityRole="link" style={{ paddingVertical: 16, borderBottomWidth: 1, borderColor: c.border, gap: 6 }}><Text style={{ color: c.text, fontSize: 18, fontWeight: '600' }}>{title}</Text>{!!subtitle && <Text style={{ color: c.secondary, lineHeight: 22 }}>{subtitle}</Text>}</Pressable></Link>;
}
export function External({ href, label = '查看来源' }: {
    href?: string;
    label?: string;
}) {
    const c = useColors();
    return href ? <Pressable accessibilityRole="link" onPress={() => void openExternal(href)} style={{ paddingVertical: 10 }}><Text style={{ color: c.tint, textDecorationLine: 'underline', fontSize: 16 }}>{label} ↗</Text></Pressable> : null;
}
export function Cover({ uri, label }: {
    uri?: string;
    label: string;
}) { return uri ? <View><Image source={{ uri: new URL(uri, 'https://hamiltonlocal.nz').href }} accessibilityLabel={label} style={{ width: '100%', aspectRatio: 1200 / 630 }} resizeMode="cover"/></View> : null; }
