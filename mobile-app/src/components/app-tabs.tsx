import { Tabs, TabList, TabTrigger, TabSlot, type TabTriggerSlotProps } from 'expo-router/ui';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarDays, House, Newspaper, Trees, UtensilsCrossed, type LucideIcon } from 'lucide-react-native';
import { shadow, useColors } from '@/constants/theme';
import { useLang } from '@/lib/i18n';

const TABS: { name: string; href: '/' | '/events' | '/food' | '/talk' | '/places'; label: string; en: string; Icon: LucideIcon }[] = [
  { name: 'index', href: '/', label: '首页', en: 'Home', Icon: House },
  { name: 'events', href: '/events', label: '活动', en: 'Events', Icon: CalendarDays },
  { name: 'food', href: '/food', label: '食堂', en: 'Eats', Icon: UtensilsCrossed },
  { name: 'places', href: '/places', label: '好去处', en: 'Outings', Icon: Trees },
  { name: 'talk', href: '/talk', label: '二三事', en: 'Talk', Icon: Newspaper },
];

/** Floating pill tab bar (same on iOS, Android and web). */
export default function AppTabs() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { t } = useLang();
  // On iPad keep the pill bar phone-sized and centred instead of stretching edge to edge.
  const side = Math.max(16, (width - 600) / 2);
  return (
    <Tabs style={{ flex: 1, backgroundColor: c.background }}>
      <TabSlot style={{ flex: 1 }} />
      <TabList asChild>
        <View style={StyleSheet.flatten([{ position: 'absolute', left: side, right: side, bottom: Math.max(insets.bottom, 12), flexDirection: 'row', backgroundColor: c.tabBar, borderRadius: 30, padding: 6, borderWidth: 1, borderColor: c.border }, shadow(c, 1.4)])}>
          {TABS.map(tab => (
            <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
              <TabButton Icon={tab.Icon}>{t(tab.label, tab.en)}</TabButton>
            </TabTrigger>
          ))}
        </View>
      </TabList>
    </Tabs>
  );
}

function TabButton({ children, isFocused, Icon, onPress, onLongPress }: TabTriggerSlotProps & { Icon: LucideIcon }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: !!isFocused }} onPress={onPress} onLongPress={onLongPress}
      style={{ flex: 1, alignItems: 'center', gap: 2, paddingVertical: 8, borderRadius: 24, backgroundColor: isFocused ? c.tint : 'transparent' }}>
      <Icon size={19} color={isFocused ? c.onTint : c.secondary} strokeWidth={isFocused ? 2.4 : 2} />
      <Text style={{ fontSize: 11, fontWeight: '700', color: isFocused ? c.onTint : c.secondary }}>{children}</Text>
    </Pressable>
  );
}
