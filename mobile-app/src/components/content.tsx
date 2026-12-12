import { type PropsWithChildren, type ReactNode } from 'react';
import { Image as RNImage, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Link, type Href } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Serif, shadow, useColors, type Palette } from '@/constants/theme';
import { openExternal, SITE } from '@/lib/links';
import { useLang } from '@/lib/i18n';

export { openExternal } from '@/lib/links';
export const TAB_BAR_SPACE = 112;

export function AppBar() {
  const c = useColors();
  const { t } = useLang();
  return (
    <View style={styles.appBar}>
      <RNImage source={require('../../assets/logo.png')} style={{ width: 38, height: 38, borderRadius: 19 }} accessibilityIgnoresInvertColors />
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>Hamilton Local</Text>
        <Text style={{ color: c.secondary, fontSize: 12 }}><Text style={{ color: c.kowhai }}>● </Text>{t('汉密尔顿生活指南', 'Your guide to life in Hamilton')}</Text>
      </View>
      <LangToggle />
    </View>
  );
}

/** 中 / EN switch in the app bar on every tab. */
export function LangToggle() {
  const c = useColors();
  const { lang, setLang } = useLang();
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', backgroundColor: c.card, borderColor: c.border, borderWidth: 1, borderRadius: 999, padding: 3 }}>
      {([['zh', '中'], ['en', 'EN']] as const).map(([id, label]) => {
        const on = lang === id;
        return (
          <Pressable key={id} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={id === 'zh' ? '中文' : 'English'} hitSlop={6} onPress={() => setLang(id)}
            style={{ paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999, backgroundColor: on ? c.tint : 'transparent' }}>
            <Text style={{ color: on ? c.onTint : c.secondary, fontSize: 13, fontWeight: '800' }}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Top-level tab screen: app bar + editorial title. */
export function TabScreen({ title, en, subtitle, children, hideTitle }: PropsWithChildren<{ title?: string; en?: string; subtitle?: string; hideTitle?: boolean }>) {
  const c = useColors();
  const { en: isEn } = useLang();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: TAB_BAR_SPACE }]} showsVerticalScrollIndicator={false}>
        <AppBar />
        {!hideTitle && !!title && (
          <View style={{ gap: 4 }}>
            <Text accessibilityRole="header" style={[styles.pageTitle, { color: c.text }]}>{isEn && en ? en : title}{!isEn && !!en && <Text style={{ color: c.secondary, fontSize: 20 }}> · {en}</Text>}</Text>
            {!!subtitle && <Text style={{ color: c.secondary, fontSize: 14, lineHeight: 20 }}>{subtitle}</Text>}
          </View>
        )}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function DetailScreen({ children }: PropsWithChildren) {
  const c = useColors();
  // iOS draws the stack header over the content; let the system inset the scroll view below it.
  return <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={[styles.scroll, { paddingBottom: 48 }]}>{children}</ScrollView>;
}

export function Title({ children, kicker }: PropsWithChildren<{ kicker?: ReactNode }>) {
  const c = useColors();
  return (
    <View style={{ gap: 8 }}>
      {!!kicker && <View style={{ flexDirection: 'row' }}>{typeof kicker === 'string' ? <Tag tone="accent">{kicker}</Tag> : kicker}</View>}
      <Text accessibilityRole="header" selectable style={[styles.title, { color: c.text }]}>{children}</Text>
    </View>
  );
}

export function SectionHeader({ title, action, href, note }: { title: string; action?: string; href?: Href; note?: string }) {
  const c = useColors();
  return (
    <View style={{ gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text accessibilityRole="header" style={[styles.sectionTitle, { color: c.text }]}>{title}</Text>
        {!!action && !!href && (
          <Link href={href} asChild>
            <Pressable hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ color: c.tint, fontSize: 13, fontWeight: '600' }}>{action}</Text>
              <ChevronRight size={14} color={c.tint} />
            </Pressable>
          </Link>
        )}
      </View>
      {!!note && <Text style={{ color: c.secondary, fontSize: 13 }}>{note}</Text>}
    </View>
  );
}

export function Section({ title, note, children, action, href }: PropsWithChildren<{ title: string; note?: string; action?: string; href?: Href }>) {
  return <View style={{ gap: 12 }}><SectionHeader title={title} note={note} action={action} href={href} />{children}</View>;
}

export function Copy({ children, muted, style }: PropsWithChildren<{ muted?: boolean; style?: object }>) {
  const c = useColors();
  return <Text selectable style={[styles.copy, { color: muted ? c.secondary : c.text }, style]}>{children}</Text>;
}

export function Card({ children, href, onPress, style }: PropsWithChildren<{ href?: Href; onPress?: () => void; style?: StyleProp<ViewStyle> }>) {
  const c = useColors();
  const box = [styles.card, { backgroundColor: c.card, borderColor: c.border }, shadow(c, 0.6), style];
  if (href) return <Link href={href} asChild><Pressable accessibilityRole="link"><View style={box}>{children}</View></Pressable></Link>;
  if (onPress) return <Pressable accessibilityRole="button" onPress={onPress}><View style={box}>{children}</View></Pressable>;
  return <View style={box}>{children}</View>;
}

export function CardTitle({ children, lines, serif }: PropsWithChildren<{ lines?: number; serif?: boolean }>) {
  const c = useColors();
  return <Text numberOfLines={lines} style={[styles.cardTitle, { color: c.text }, serif && { fontFamily: Serif, fontSize: 18, lineHeight: 26 }]}>{children}</Text>;
}

export function Meta({ children, lines }: PropsWithChildren<{ lines?: number }>) {
  const c = useColors();
  return <Text numberOfLines={lines} style={{ color: c.secondary, fontSize: 13, lineHeight: 19 }}>{children}</Text>;
}

export type Tone = 'plain' | 'green' | 'kowhai' | 'accent' | 'blue' | 'solid';
export const toneColors = (c: Palette, tone: Tone) => ({
  plain: { bg: c.chip, fg: c.secondary },
  green: { bg: c.soft, fg: c.tint },
  kowhai: { bg: c.kowhaiSoft, fg: c.kowhai },
  accent: { bg: c.accent, fg: '#FFFFFF' },
  blue: { bg: c.blueSoft, fg: c.blue },
  solid: { bg: c.tint, fg: c.onTint },
}[tone]);

export function Tag({ children, tone = 'plain' }: PropsWithChildren<{ tone?: Tone }>) {
  const c = useColors();
  const t = toneColors(c, tone);
  return <View style={[styles.tag, { backgroundColor: t.bg }]}><Text style={{ color: t.fg, fontSize: 11, fontWeight: '700' }}>{children}</Text></View>;
}

export function Tags({ children }: PropsWithChildren) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>{children}</View>;
}

export function Chips<T extends string>({ options, value, onChange, wrap }: { options: { id: T; label: string; sub?: string }[]; value: T; onChange: (id: T) => void; wrap?: boolean }) {
  const c = useColors();
  const items = options.map(o => {
        const on = o.id === value;
        return (
          <Pressable key={o.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(o.id)}
            style={[styles.chip, { backgroundColor: on ? c.tint : c.card, borderColor: on ? c.tint : c.border }]}>
            <Text style={{ color: on ? c.onTint : c.text, fontSize: 13, fontWeight: '700' }}>{o.label}</Text>
            {!!o.sub && <Text style={{ color: on ? c.onTint : c.secondary, fontSize: 12, fontWeight: '600', opacity: on ? 0.85 : 1 }}>{o.sub}</Text>}
          </Pressable>
        );
      });
  // wrap: every option visible at once, no sideways scrolling.
  if (wrap) return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{items}</View>;
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>{items}</ScrollView>;
}

export function InfoRow({ icon, label, children, onPress }: PropsWithChildren<{ icon: ReactNode; label: string; onPress?: () => void }>) {
  const c = useColors();
  const body = (
    <View style={styles.infoRow}>
      <View style={[styles.iconBox, { backgroundColor: icon ? c.soft : 'transparent' }]}>{icon}</View>
      <View style={{ flex: 1, gap: 2 }}>
        {!!label && <Text style={{ color: c.secondary, fontSize: 12 }}>{label}</Text>}
        <Text selectable={!onPress} style={{ color: c.text, fontSize: 15, lineHeight: 22, fontWeight: '500' }}>{children}</Text>
      </View>
      {!!onPress && <ChevronRight size={16} color={c.secondary} style={{ marginTop: 12 }} />}
    </View>
  );
  return onPress ? <Pressable accessibilityRole="link" onPress={onPress}>{body}</Pressable> : body;
}

export function Button({ label, onPress, kind = 'primary', icon }: { label: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'kowhai'; icon?: ReactNode }) {
  const c = useColors();
  const bg = kind === 'primary' ? c.tint : kind === 'kowhai' ? c.kowhai : 'transparent';
  const fg = kind === 'secondary' ? c.tint : kind === 'kowhai' ? '#FFFFFF' : c.onTint;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.button, { backgroundColor: bg, borderColor: kind === 'secondary' ? c.tint : bg }, pressed && styles.pressed]}>
      {icon}
      <Text style={{ color: fg, fontSize: 15, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

export function Buttons({ children }: PropsWithChildren) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{children}</View>;
}

export function SourceLink({ href, label }: { href?: string; label?: string }) {
  const c = useColors();
  const { t } = useLang();
  label ??= t('来源', 'Source');
  if (!href) return null;
  return <Text accessibilityRole="link" onPress={() => void openExternal(href)} style={{ color: c.tint, fontSize: 13, fontWeight: '600' }}>{label} ↗</Text>;
}

export function Cover({ uri, label, radius = 20 }: { uri?: string; label: string; radius?: number }) {
  if (!uri) return null;
  return <Image source={{ uri: new URL(uri, SITE).href }} accessibilityLabel={label} style={{ width: '100%', aspectRatio: 1200 / 630, borderRadius: radius }} contentFit="cover" transition={150} />;
}

export function Callout({ children, title, tone = 'green' }: PropsWithChildren<{ title?: string; tone?: 'green' | 'kowhai' }>) {
  const c = useColors();
  const bg = tone === 'kowhai' ? c.kowhaiSoft : c.soft;
  const fg = tone === 'kowhai' ? c.kowhai : c.tint;
  return (
    <View style={[styles.callout, { backgroundColor: bg }]}>
      {!!title && <Text style={{ color: fg, fontWeight: '800', fontSize: 13 }}>{title}</Text>}
      {children}
    </View>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  const c = useColors();
  return <Text style={{ color: c.secondary, textAlign: 'center', paddingVertical: 24 }}>{children}</Text>;
}

export function Bullets({ items }: { items: string[] }) {
  const c = useColors();
  return (
    <View style={{ gap: 10 }}>
      {items.map((t, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.kowhai, marginTop: 10 }} />
          <Text selectable style={{ flex: 1, color: c.text, fontSize: 16, lineHeight: 26 }}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // Cap the reading width on iPad / wide screens and keep it centred.
  scroll: { padding: 20, gap: 20, width: '100%', maxWidth: 820, alignSelf: 'center' },
  appBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 2 },
  pageTitle: { fontFamily: Serif, fontSize: 28, fontWeight: '700', lineHeight: 36 },
  title: { fontFamily: Serif, fontSize: 25, fontWeight: '700', lineHeight: 35 },
  sectionTitle: { fontSize: 17, fontWeight: '800' },
  copy: { fontSize: 16, lineHeight: 26 },
  card: { borderWidth: 1, borderRadius: 22, padding: 16, gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: '700', lineHeight: 23 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  tag: { borderRadius: 7, paddingHorizontal: 8, paddingVertical: 3 },
  chip: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row', gap: 6, alignItems: 'center' },
  infoRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 6 },
  iconBox: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  button: { borderRadius: 16, borderWidth: 1.5, paddingHorizontal: 18, paddingVertical: 13, alignItems: 'center', justifyContent: 'center', flexGrow: 1, flexDirection: 'row', gap: 8 },
  callout: { borderRadius: 18, padding: 16, gap: 6 },
});
