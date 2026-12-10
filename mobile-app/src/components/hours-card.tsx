import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import { ChevronRight } from 'lucide-react-native';
import { Card, Meta, Tag, Tags } from '@/components/content';
import { useColors } from '@/constants/theme';
import { bracket, hm, nzClock, sunDay } from '@/lib/hours';
import { frameSource, useHoursManifest } from '@/lib/hours-data';

/** Home-screen entry to 汉密尔顿一日: the scene frame nearest to now, plus today's sunrise and sunset. */
export function HoursCard() {
  const c = useColors();
  const m = useHoursManifest();
  const now = nzClock();
  const b = bracket(m.frames, now.minutes);
  const frame = m.frames[b.mix < 0.5 ? b.a : b.b];
  const sun = sunDay(now.date, m.lat, m.lng);
  return (
    <Card href="/hours" style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 }}>
      <Image source={frameSource(m, m.weathers[0], frame)} style={{ width: 64, height: 80, borderRadius: 14 }} contentFit="cover" cachePolicy="disk" accessibilityIgnoresInvertColors />
      <View style={{ flex: 1, gap: 4 }}>
        <Tags><Tag tone="kowhai">汉密尔顿一日</Tag></Tags>
        <Text style={{ color: c.text, fontSize: 15, fontWeight: '700', lineHeight: 21 }}>拖动时间轴，看 Waikato 河从日出到深夜</Text>
        <Meta>今天日出 {hm(sun.sunrise)} · 日落 {hm(sun.sunset)}</Meta>
      </View>
      <ChevronRight size={18} color={c.secondary} />
    </Card>
  );
}
