import { View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { Clock, DollarSign, MapPin } from 'lucide-react-native';
import { useColors } from '@/constants/theme';
import { Button, Buttons, Card, Copy, DetailScreen, InfoRow, Meta, Section, SourceLink, Tag, Tags, Title } from '@/components/content';
import { useData } from '@/data';
import { occasionLabel, photoPosition, photoUrl } from '@/lib/food';
import { openExternal, openMap } from '@/lib/links';

export default function FoodDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData('food');
  const c = useColors();
  const p = data.places.find(x => x.id === id);
  if (!p) return <DetailScreen><Title>没找到这家店</Title><Copy muted>请返回列表。</Copy></DetailScreen>;

  return (
    <DetailScreen>
      {!!photoUrl(p) && <Image source={{ uri: photoUrl(p) }} accessibilityLabel={p.name} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 20, backgroundColor: c.soft }} contentFit="cover" contentPosition={photoPosition(p)} transition={150} />}
      <View style={{ gap: 4 }}>
        <Title kicker={p.cuisineZh ?? undefined}>{p.name}</Title>
        {!!p.nameZh && <Meta>{p.nameZh}</Meta>}
      </View>
      {!!p.occasions.length && <Tags>{p.occasions.map(o => <Tag key={o.id} tone="green">{occasionLabel(o.id)}</Tag>)}</Tags>}
      <Card>
        <InfoRow icon={<MapPin size={18} color={c.tint} />} label="地址 · 点开地图" onPress={() => openMap(`${p.name}, ${p.address}`)}>{p.address}</InfoRow>
        {p.hours.map((h, i) => <InfoRow key={i} icon={i === 0 ? <Clock size={18} color={c.tint} /> : null} label={i === 0 ? '营业时间' : ''} onPress={() => void openExternal(h.url)}>{h.text}</InfoRow>)}
        {!!p.price && <InfoRow icon={<DollarSign size={18} color={c.tint} />} label="价格" onPress={() => void openExternal(p.price!.url)}>{p.price.text}</InfoRow>}
      </Card>
      <Buttons>
        <Button label="餐厅官网" onPress={() => void openExternal(p.website)} />
        <Button kind="secondary" label="导航过去" onPress={() => openMap(`${p.name}, ${p.address}`)} />
      </Buttons>
      {!!p.occasions.length && (
        <Section title="适合什么场合">
          {p.occasions.map(o => (
            <View key={o.id} style={{ gap: 2 }}>
              <Meta>{occasionLabel(o.id)}</Meta>
              <Copy>{o.whyZh}</Copy>
            </View>
          ))}
        </Section>
      )}
      {!!p.facts.length && (
        <Section title="店家资料" note="每条都附来源">
          {p.facts.map((f, i) => (
            <View key={i} style={{ gap: 2 }}>
              <Copy>{f.zh}</Copy>
              <SourceLink href={f.url} />
            </View>
          ))}
        </Section>
      )}
      <Meta>资料核对日期：{data.checked}。营业时间和价格以店家为准。</Meta>
    </DetailScreen>
  );
}
