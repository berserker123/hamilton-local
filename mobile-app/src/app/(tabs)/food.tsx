import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, CardTitle, Chips, Copy, Meta, Section, SourceLink, Tag, Tags, TabScreen } from '@/components/content';
import { useData } from '@/data';
import type { FoodPlace } from '@/data/types';
import { cleanWhere, FOOD_OCCASIONS, PERKS_ID, placesFor } from '@/lib/food';

export default function Food() {
  const data = useData('food');
  const [occasion, setOccasion] = useState<string>(FOOD_OCCASIONS[0].id);
  const options = [
    ...FOOD_OCCASIONS.map(o => ({ id: o.id as string, label: o.zh, sub: `${placesFor(data.places, o.id).length} 家` })),
    { id: PERKS_ID, label: '🎂 生日福利', sub: `${data.perks.length} 家` },
  ];
  const places = occasion === PERKS_ID ? [] : placesFor(data.places, occasion);

  const pickOne = () => {
    const p = data.places[Math.floor(Math.random() * data.places.length)];
    if (p) router.push({ pathname: '/food/[id]', params: { id: p.id } });
  };

  return (
    <TabScreen title="屯里食堂" subtitle={`按场合找地方吃饭。不打分，只列餐厅官网能查到的事实，每条都附来源。共 ${data.places.length} 家。`}>
      <Button label="🎲 不知道吃啥？帮我选一家" onPress={pickOne} />
      <Chips options={options} value={occasion} onChange={setOccasion} />
      {occasion === PERKS_ID ? (
        <Section title="生日福利" note="使用条件以商家说明为准">
          {data.perks.map(p => (
            <Card key={p.name}>
              <CardTitle>{p.name}</CardTitle>
              <Meta>{cleanWhere(p.where)}</Meta>
              <Copy>{p.perkZh}</Copy>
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
  const why = p.occasions.find(o => o.id === occasion)?.whyZh;
  return (
    <Card href={{ pathname: '/food/[id]', params: { id: p.id } }}>
      <View style={{ gap: 2 }}>
        <CardTitle>{p.name}</CardTitle>
        {!!p.nameZh && <Meta>{p.nameZh}</Meta>}
      </View>
      <Tags>
        {!!p.cuisineZh && <Tag tone="green">{p.cuisineZh}</Tag>}
        {!!p.suburb && <Tag>{p.suburb}</Tag>}
      </Tags>
      {!!why && <Copy style={{ fontSize: 15, lineHeight: 23 }}>{why}</Copy>}
    </Card>
  );
}
