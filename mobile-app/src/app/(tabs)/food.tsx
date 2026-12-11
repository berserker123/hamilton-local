import { useState } from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Dices } from 'lucide-react-native';
import { Card, CardTitle, Chips, Copy, Meta, Section, SourceLink, TabScreen } from '@/components/content';
import { Serif, shadow, useColors } from '@/constants/theme';
import { useData } from '@/data';
import type { FoodPlace } from '@/data/types';
import { ALL_CUISINES_ID, ALL_RESTAURANTS_ID, cleanWhere, FOOD_CUISINES, FOOD_OCCASIONS, inCuisine, occasionLabel, PERKS_ID, photoPosition, photoUrl, placesFor } from '@/lib/food';

export default function Food() {
  const c = useColors();
  const data = useData('food');
  const [occasion, setOccasion] = useState<string>(FOOD_OCCASIONS[0].id);
  const [cuisine, setCuisine] = useState<string>(ALL_CUISINES_ID);
  const options = [
    { id: ALL_RESTAURANTS_ID, label: '全部餐厅', sub: String(data.places.length) },
    ...FOOD_OCCASIONS.map(o => ({ id: o.id as string, label: o.zh, sub: String(placesFor(data.places, o.id).length) })),
    { id: PERKS_ID, label: '生日福利', sub: String(data.perks.length) },
  ];
  const ofOccasion = occasion === PERKS_ID ? [] : placesFor(data.places, occasion);
  // Older bundled data has no cuisine ids: then hide the cuisine row instead of showing empty counts.
  const hasCuisines = data.places.some(p => p.cuisines?.length);
  const cuisineOptions = [
    { id: ALL_CUISINES_ID, label: '全部', sub: String(ofOccasion.length) },
    ...FOOD_CUISINES.map(k => ({ id: k.id as string, label: k.zh, sub: String(inCuisine(ofOccasion, k.id).length) })),
  ];
  const places = inCuisine(ofOccasion, hasCuisines ? cuisine : ALL_CUISINES_ID);
  const cuisineName = cuisine === ALL_CUISINES_ID ? '' : FOOD_CUISINES.find(k => k.id === cuisine)?.zh;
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
      {occasion !== PERKS_ID && hasCuisines && <Chips options={cuisineOptions} value={cuisine} onChange={setCuisine} />}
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
        <Section title={`${[occasionLabel(occasion), hasCuisines ? cuisineName : ''].filter(Boolean).join(' · ')} · ${places.length} 家`} note="按店名字母排序，不分先后">
          {places.length ? places.map(p => <PlaceCard key={p.id} place={p} occasion={occasion} />) : <Meta>这个组合下暂时没有餐厅，换个菜系看看。</Meta>}
        </Section>
      )}
      <Meta>资料核对日期：{data.checked}</Meta>
    </TabScreen>
  );
}

function PlaceCard({ place: p, occasion }: { place: FoodPlace; occasion: string }) {
  const c = useColors();
  // 全部餐厅: no single occasion, so show the first reason (same as the website).
  const why = (occasion === ALL_RESTAURANTS_ID ? p.occasions[0] : p.occasions.find(o => o.id === occasion))?.whyZh;
  const uri = photoUrl(p);
  return (
    <Card href={{ pathname: '/food/[id]', params: { id: p.id } }} style={uri ? { padding: 0, overflow: 'hidden' } : undefined}>
      {!!uri && <Image source={{ uri }} accessibilityLabel={p.name} style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: c.soft }} contentFit="cover" contentPosition={photoPosition(p)} transition={150} />}
      <View style={{ gap: 8, padding: uri ? 16 : 0 }}>
        <View style={{ gap: 2 }}>
          <CardTitle>{p.name}{!!p.nameZh && <Text style={{ color: c.secondary, fontWeight: '600' }}>  {p.nameZh}</Text>}</CardTitle>
          <Meta>{[p.cuisineZh, p.suburb].filter(Boolean).join(' · ')}</Meta>
        </View>
        {!!why && <Text style={{ color: c.text, fontSize: 14, lineHeight: 21 }}>{why}</Text>}
      </View>
    </Card>
  );
}
