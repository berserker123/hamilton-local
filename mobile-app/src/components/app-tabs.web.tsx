import { Tabs, TabList, TabTrigger, TabSlot } from 'expo-router/ui';
import { Text, View } from 'react-native';
import { useColors } from '@/constants/theme';
export default function AppTabs() {
    const c = useColors();
    return <Tabs style={{ flex: 1, backgroundColor: c.background }}><TabSlot style={{ flex: 1 }}/><TabList asChild><View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: c.border, padding: 14, justifyContent: 'space-around' }}><TabTrigger name="events" href="/"><Text style={{ color: c.tint }}>本周活动</Text></TabTrigger><TabTrigger name="food" href="/food"><Text style={{ color: c.tint }}>屯里食堂</Text></TabTrigger><TabTrigger name="talk" href="/talk"><Text style={{ color: c.tint }}>屯里二三事</Text></TabTrigger></View></TabList></Tabs>;
}
