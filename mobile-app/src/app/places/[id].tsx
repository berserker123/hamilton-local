import { View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { Clock, DollarSign, MapPin } from 'lucide-react-native';
import { useColors } from '@/constants/theme';
import { Button, Buttons, Card, Copy, DetailScreen, InfoRow, Meta, SourceLink, Tag, Tags, Title } from '@/components/content';
import { useData } from '@/data';
import { distanceLabel, outingPhoto, outingPhotoPosition, photoCreditLine } from '@/lib/places';
import { openExternal, openMap } from '@/lib/links';

export default function OutingDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData('places');
  const c = useColors();
  const p = data.places.find(x => x.id === id);
  if (!p) return <DetailScreen><Title>没找到这个地方</Title><Copy muted>请返回列表。</Copy></DetailScreen>;
  const uri = outingPhoto(p);
  const credit = photoCreditLine(p);
  const where = `${p.name}, ${p.address}`;
  return (
    <DetailScreen>
      {!!uri && (
        <View style={{ gap: 4 }}>
          <Image source={{ uri }} accessibilityLabel={p.photoAlt ?? p.zh} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 20, backgroundColor: c.soft }} contentFit="cover" contentPosition={outingPhotoPosition(p)} transition={150} />
          {!!credit && <Meta>{credit}</Meta>}
        </View>
      )}
      <View style={{ gap: 4 }}>
        <Title kicker={p.tag}>{p.zh}</Title>
        <Meta>{p.name} · {distanceLabel(p)}</Meta>
      </View>
      <Tags>
        {p.free && <Tag tone="green">免费开放</Tag>}
        <Tag>{p.indoor ? '室内' : '户外'}</Tag>
      </Tags>
      {!!p.description && <Copy>{p.description}</Copy>}
      <Card>
        <InfoRow icon={<MapPin size={18} color={c.tint} />} label="地址 · 点开地图" onPress={() => openMap(where)}>{p.address}</InfoRow>
        {!!p.hours && <InfoRow icon={<Clock size={18} color={c.tint} />} label="开放时间">{p.hours}</InfoRow>}
        {!!p.price && <InfoRow icon={<DollarSign size={18} color={c.tint} />} label="费用">{p.price}</InfoRow>}
      </Card>
      <Buttons>
        <Button label="官方页面" onPress={() => void openExternal(p.url)} />
        <Button kind="secondary" label="导航过去" onPress={() => openMap(where)} />
      </Buttons>
      {!!p.source && p.source !== p.url && <SourceLink href={p.source} label="资料来源" />}
      <Meta>开放时间和费用以官方页面为准。</Meta>
    </DetailScreen>
  );
}
