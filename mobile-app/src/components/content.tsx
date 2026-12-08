import { type PropsWithChildren, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Link, type Href } from 'expo-router';
import { useColors } from '@/constants/theme';
import { openExternal, SITE } from '@/lib/links';

export { openExternal } from '@/lib/links';

/** Top-level tab screen with a large title. */
export function TabScreen({ title, subtitle, children }: PropsWithChildren<{ title: string; subtitle?: string }>) {
  const c = useColors();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={[styles.bigTitle, { color: c.text }]}>{title}</Text>
          {!!subtitle && <Text style={[styles.subtitle, { color: c.secondary }]}>{subtitle}</Text>}
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

/** Detail screen under the stack header. */
export function DetailScreen({ children }: PropsWithChildren) {
  const c = useColors();
  return <ScrollView style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={styles.scroll}>{children}</ScrollView>;
}

export function Title({ children, kicker }: PropsWithChildren<{ kicker?: string }>) {
  const c = useColors();
  return (
    <View style={{ gap: 6 }}>
      {!!kicker && <Text style={[styles.kicker, { color: c.accent }]}>{kicker}</Text>}
      <Text accessibilityRole="header" selectable style={[styles.title, { color: c.text }]}>{children}</Text>
    </View>
  );
}

export function Section({ title, note, children }: PropsWithChildren<{ title: string; note?: string }>) {
  const c = useColors();
  return (
    <View style={{ gap: 10 }}>
      <View style={{ gap: 2 }}>
        <Text accessibilityRole="header" style={[styles.sectionTitle, { color: c.text }]}>{title}</Text>
        {!!note && <Text style={{ color: c.secondary, fontSize: 13 }}>{note}</Text>}
      </View>
      {children}
    </View>
  );
}

export function Copy({ children, muted, style }: PropsWithChildren<{ muted?: boolean; style?: object }>) {
  const c = useColors();
  return <Text selectable style={[styles.copy, { color: muted ? c.secondary : c.text }, style]}>{children}</Text>;
}

export function Card({ children, href, onPress, style }: PropsWithChildren<{ href?: Href; onPress?: () => void; style?: StyleProp<ViewStyle> }>) {
  const c = useColors();
  const box = [styles.card, { backgroundColor: c.card, borderColor: c.border }, style];
  if (href) return <Link href={href} asChild><Pressable accessibilityRole="link"><View style={box}>{children}</View></Pressable></Link>;
  if (onPress) return <Pressable accessibilityRole="button" onPress={onPress}><View style={box}>{children}</View></Pressable>;
  return <View style={box}>{children}</View>;
}

export function CardTitle({ children, lines }: PropsWithChildren<{ lines?: number }>) {
  const c = useColors();
  return <Text numberOfLines={lines} style={[styles.cardTitle, { color: c.text }]}>{children}</Text>;
}

export function Meta({ children, lines }: PropsWithChildren<{ lines?: number }>) {
  const c = useColors();
  return <Text numberOfLines={lines} style={{ color: c.secondary, fontSize: 14, lineHeight: 20 }}>{children}</Text>;
}

export function Tag({ children, tone = 'plain' }: PropsWithChildren<{ tone?: 'plain' | 'green' | 'accent' }>) {
  const c = useColors();
  const bg = tone === 'green' ? c.soft : tone === 'accent' ? 'transparent' : c.chip;
  const fg = tone === 'green' ? c.tint : tone === 'accent' ? c.accent : c.secondary;
  return <View style={[styles.tag, { backgroundColor: bg, borderColor: tone === 'accent' ? c.accent : 'transparent' }]}><Text style={{ color: fg, fontSize: 12, fontWeight: '600' }}>{children}</Text></View>;
}

export function Tags({ children }: PropsWithChildren) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{children}</View>;
}

export function Chips<T extends string>({ options, value, onChange }: { options: { id: T; label: string; sub?: string }[]; value: T; onChange: (id: T) => void }) {
  const c = useColors();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
      {options.map(o => {
        const on = o.id === value;
        return (
          <Pressable key={o.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(o.id)}
            style={[styles.chip, { backgroundColor: on ? c.tint : c.card, borderColor: on ? c.tint : c.border }]}>
            <Text style={{ color: on ? c.onTint : c.text, fontSize: 14, fontWeight: '600' }}>{o.label}</Text>
            {!!o.sub && <Text style={{ color: on ? c.onTint : c.secondary, fontSize: 11 }}>{o.sub}</Text>}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function InfoRow({ icon, label, children, onPress }: PropsWithChildren<{ icon: string; label: string; onPress?: () => void }>) {
  const c = useColors();
  const body = (
    <View style={styles.infoRow}>
      <Text style={styles.infoIcon}>{icon}</Text>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: c.secondary, fontSize: 12 }}>{label}</Text>
        <Text selectable={!onPress} style={{ color: onPress ? c.tint : c.text, fontSize: 16, lineHeight: 23 }}>{children}</Text>
      </View>
    </View>
  );
  return onPress ? <Pressable accessibilityRole="link" onPress={onPress}>{body}</Pressable> : body;
}

export function Button({ label, onPress, kind = 'primary' }: { label: string; onPress: () => void; kind?: 'primary' | 'secondary' }) {
  const c = useColors();
  const primary = kind === 'primary';
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.button, { backgroundColor: primary ? c.tint : 'transparent', borderColor: c.tint }, pressed && styles.pressed]}>
      <Text style={{ color: primary ? c.onTint : c.tint, fontSize: 16, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

export function Buttons({ children }: PropsWithChildren) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{children}</View>;
}

/** Inline source link, e.g. under a fact. */
export function SourceLink({ href, label = '来源' }: { href?: string; label?: string }) {
  const c = useColors();
  if (!href) return null;
  return <Text accessibilityRole="link" onPress={() => void openExternal(href)} style={{ color: c.tint, fontSize: 13 }}>{label} ↗</Text>;
}

export function External({ href, label = '查看来源' }: { href?: string; label?: string }) {
  const c = useColors();
  if (!href) return null;
  return (
    <Pressable accessibilityRole="link" onPress={() => void openExternal(href)} style={{ paddingVertical: 6 }}>
      <Text style={{ color: c.tint, fontSize: 15, lineHeight: 22 }}>{label} ↗</Text>
    </Pressable>
  );
}

export function Cover({ uri, label, radius = 14 }: { uri?: string; label: string; radius?: number }) {
  if (!uri) return null;
  return <Image source={{ uri: new URL(uri, SITE).href }} accessibilityLabel={label} style={{ width: '100%', aspectRatio: 1200 / 630, borderRadius: radius }} contentFit="cover" transition={150} />;
}

export function Callout({ children, title }: PropsWithChildren<{ title?: string }>) {
  const c = useColors();
  return (
    <View style={[styles.callout, { backgroundColor: c.soft, borderColor: c.tint }]}>
      {!!title && <Text style={{ color: c.tint, fontWeight: '700', fontSize: 13 }}>{title}</Text>}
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
    <View style={{ gap: 8 }}>
      {items.map((t, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
          <Text style={{ color: c.tint, fontSize: 16, lineHeight: 25 }}>•</Text>
          <Text selectable style={{ flex: 1, color: c.text, fontSize: 16, lineHeight: 25 }}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 20, paddingBottom: 48, gap: 18 },
  header: { gap: 4, paddingTop: 4 },
  bigTitle: { fontSize: 30, fontWeight: '800', letterSpacing: 0.5 },
  subtitle: { fontSize: 15, lineHeight: 21 },
  kicker: { fontSize: 13, fontWeight: '700', letterSpacing: 0.5 },
  title: { fontSize: 24, fontWeight: '800', lineHeight: 32 },
  sectionTitle: { fontSize: 19, fontWeight: '800' },
  copy: { fontSize: 16, lineHeight: 26 },
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 16, padding: 16, gap: 8 },
  cardTitle: { fontSize: 17, fontWeight: '700', lineHeight: 24 },
  pressed: { opacity: 0.75 },
  tag: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3, borderWidth: 1 },
  chip: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8, alignItems: 'center' },
  infoRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 4 },
  infoIcon: { fontSize: 18, width: 24, textAlign: 'center', marginTop: 12 },
  button: { borderRadius: 12, borderWidth: 1.5, paddingHorizontal: 18, paddingVertical: 12, alignItems: 'center', flexGrow: 1 },
  callout: { borderLeftWidth: 4, borderRadius: 12, padding: 14, gap: 6 },
});
