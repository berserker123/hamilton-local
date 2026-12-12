import { useState } from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Card, CardTitle, Chips, Meta, Section, TabScreen } from '@/components/content';
import { useColors } from '@/constants/theme';
import { useData } from '@/data';
import type { Outing } from '@/data/types';
import { useLang } from '@/lib/i18n';
import { ALL, DISTANCES, distanceLabel, ofDistance, ofType, outingPhoto, outingPhotoPosition, PLACE_TYPES } from '@/lib/places';

export default function Places() {
  const data = useData('places');
  const { t } = useLang();
  const [type, setType] = useState(ALL);
  const [distance, setDistance] = useState(ALL);
  const typed = ofType(data.places, type);
  const shown = ofDistance(typed, distance);
  const typeOptions = [
    { id: ALL, label: t('全部', 'All'), sub: String(ofDistance(data.places, distance).length) },
    ...PLACE_TYPES.map(k => ({ id: k.id, label: t(k.zh, k.en), sub: String(ofDistance(ofType(data.places, k.id), distance).length) })),
  ];
  const distanceOptions = DISTANCES.map(d => ({ id: d.id, label: t(d.zh, d.en), sub: String(ofDistance(typed, d.id).length) }));
  return (
    <TabScreen title="日常好去处" en="Everyday outings" subtitle={t(`${data.places.length} 处，从公园到步道，找一处适合今天出门的地方`, `${data.places.length} places. Find a park, a walk or somewhere to spend a little time outside.`)}>
      <Chips wrap options={typeOptions} value={type} onChange={setType} />
      <Chips options={distanceOptions} value={distance} onChange={setDistance} />
      <Section title={t(`${shown.length} 处`, `${shown.length} places`)} note={t('距离为离市中心大约公里数', 'Distances are rough km from the city centre')}>
        {shown.length ? shown.map(p => <OutingCard key={p.id} place={p} />) : <Meta>{t('这个组合下暂时没有地方，换个筛选看看。', 'Nothing matches. Try another filter.')}</Meta>}
      </Section>
    </TabScreen>
  );
}

function OutingCard({ place: p }: { place: Outing }) {
  const c = useColors();
  const { t, en } = useLang();
  const uri = outingPhoto(p);
  const tags = [t(p.tag, p.en?.tag), p.free ? t('免费开放', 'Free') : ''].filter(Boolean);
  return (
    <Card href={{ pathname: '/places/[id]', params: { id: p.id } }} style={uri ? { padding: 0, overflow: 'hidden' } : undefined}>
      {!!uri && (
        <View>
          <Image source={{ uri }} accessibilityLabel={t(p.photoAlt ?? p.zh, p.en?.photoAlt ?? p.name)} style={{ width: '100%', aspectRatio: 16 / 9, backgroundColor: c.soft }} contentFit="cover" contentPosition={outingPhotoPosition(p)} transition={150} />
          <Text style={{ position: 'absolute', left: 12, bottom: 12, backgroundColor: 'rgba(20,32,26,0.72)', color: '#fff', fontSize: 12, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, overflow: 'hidden' }}>{distanceLabel(p, en)}</Text>
        </View>
      )}
      <View style={{ gap: 8, padding: uri ? 16 : 0 }}>
        <View style={{ gap: 2 }}>
          <CardTitle>{en ? p.name : p.zh}</CardTitle>
          <Meta>{en ? p.zh : p.name}{!uri ? ` · ${distanceLabel(p, en)}` : ''}</Meta>
        </View>
        {!!p.description && <Text style={{ color: c.text, fontSize: 14, lineHeight: 21 }}>{t(p.description, p.en?.description)}</Text>}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {tags.map(t => <Text key={t} style={{ color: c.tint, backgroundColor: c.soft, fontSize: 12, fontWeight: '700', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, overflow: 'hidden' }}>{t}</Text>)}
        </View>
      </View>
    </Card>
  );
}
