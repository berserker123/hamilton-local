import { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Dices } from 'lucide-react-native';
import { Card, CardTitle, Chips, Copy, Meta, Section, SourceLink, TabScreen } from '@/components/content';
import { Serif, shadow, useColors } from '@/constants/theme';
import { useData } from '@/data';
import type { FoodPlace } from '@/data/types';
import { cleanWhere, FOOD_OCCASIONS, PERKS_ID, placesFor } from '@/lib/food';

export default function Food() {
  const c = useColors();
  const data = useData('food');
  const [occasion, setOccasion] = useState<string>(FOOD_OCCASIONS[0].id);
  const options = [
    ...FOOD_OCCASIONS.map(o => ({ id: o.id as string, label: o.zh, sub: String(placesFor(data.places, o.id).length) })),
    { id: PERKS_ID, label: '生日福利', sub: String(data.perks.length) },
  ];
  const places = occasion === PERKS_ID ? [] : placesFor(data.places, occasion);
  const pickOne = () => {
    const p = data.places[Math.floor(Math.random() * data.places.length)];
    if (p) router.push({ pathname: '/food/[id]', params: { id: p.id } });
  };

  return (
    <TabScreen title="屯里食堂" en="Tron Eats" subtitle={`${data.places.length} 家餐厅，按场合找，不打分，每条都附来源`}>
      <View style={[{ borderRadius: 26, overflow: 'hidden' }, shadow(c, 1.4)]}>
        <LinearGradient colors={['#E0752A', '#C85A32']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 18, gap: 10 }}>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '700' }}>今天没主意？</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <Text style={{ color: '#fff', fontFamily: Serif, fontSize: 22, fontWeight: '700', flex: 1 }}>摇一个，顿顿不重样</Text>
            <Text onPress={pickOne} accessibilityRole="button" style={{ backgroundColor: '#fff', color: '#C85A32', fontWeight: '800', fontSize: 14, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, overflow: 'hidden' }}>
              <Dices size={14} color="#C85A32" /> 摇一摇
            </Text>
          </View>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>从全部 {data.places.length} 家里随机挑一家</Text>
        </LinearGradient>
      </View>
      <Chips wrap options={options} value={occasion} onChange={setOccasion} />
      {occasion === PERKS_ID ? (
        <Section title="生日福利" note="使用条件以商家说明为准">
          {data.perks.map(p => (
            <Card key={p.name}>
              <CardTitle>{p.name}</CardTitle>
              <Meta>{cleanWhere(p.where)}</Meta>
              <Copy style={{ fontSize: 15, lineHeight: 23, fontWeight: '600' }}>{p.perkZh}</Copy>
              <Meta>{p.conditionsZh}</Meta>
              <SourceLink href={p.url} label="商家说明" />
            </Card>
          ))}
        </Section>
      ) : (
        <Section title={`${FOOD_OCCASIONS.find(o => o.id === occasion)?.zh} · ${places.length} 家`} note="按店名字母排序，不分先后">
          {places.map(p => <PlaceCard key={p.id} place={p} occasion={occasion} />)}
        </Section>
      )}
      <Meta>资料核对日期：{data.checked}</Meta>
    </TabScreen>
  );
}

function PlaceCard({ place: p, occasion }: { place: FoodPlace; occasion: string }) {
  const c = useColors();
  const why = p.occasions.find(o => o.id === occasion)?.whyZh;
  return (
    <Card href={{ pathname: '/food/[id]', params: { id: p.id } }}>
      <View style={{ gap: 2 }}>
        <CardTitle>{p.name}{!!p.nameZh && <Text style={{ color: c.secondary, fontWeight: '600' }}>  {p.nameZh}</Text>}</CardTitle>
        <Meta>{[p.cuisineZh, p.suburb].filter(Boolean).join(' · ')}</Meta>
      </View>
      {!!why && <Text style={{ color: c.text, fontSize: 14, lineHeight: 21 }}>{why}</Text>}
    </Card>
  );
}
