import { NativeTabs } from 'expo-router/native-tabs';
import { useColors } from '@/constants/theme';
export default function AppTabs() {
    const c = useColors();
    return <NativeTabs backgroundColor={c.background} tintColor={c.tint}>
    <NativeTabs.Trigger name="index"><NativeTabs.Trigger.Label>本周活动</NativeTabs.Trigger.Label><NativeTabs.Trigger.Icon sf="calendar" md="event"/></NativeTabs.Trigger>
    <NativeTabs.Trigger name="food"><NativeTabs.Trigger.Label>屯里食堂</NativeTabs.Trigger.Label><NativeTabs.Trigger.Icon sf="fork.knife" md="restaurant"/></NativeTabs.Trigger>
    <NativeTabs.Trigger name="talk"><NativeTabs.Trigger.Label>屯里二三事</NativeTabs.Trigger.Label><NativeTabs.Trigger.Icon sf="newspaper" md="article"/></NativeTabs.Trigger>
  </NativeTabs>;
}
