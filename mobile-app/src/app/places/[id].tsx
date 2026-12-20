import { View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { Clock, DollarSign, MapPin } from 'lucide-react-native';
import { useColors } from '@/constants/theme';
import { Button, Buttons, Card, Copy, DetailScreen, InfoRow, Meta, SourceLink, Tag, Tags, Title } from '@/components/content';
import { useData } from '@/data';
import { distanceLabel, outingPhoto, outingPhotoPosition, photoCreditLine } from '@/lib/places';
import { openExternal, openMap } from '@/lib/links';
import { useLang } from '@/lib/i18n';

export default function OutingDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData('places');
  const c = useColors();
  const { t, en } = useLang();
  const p = data.places.find(x => x.id === id);
  if (!p) return <DetailScreen><Title>{t('没找到这个地方', 'Place not found')}</Title><Copy muted>{t('请返回列表。', 'Please go back to the list.')}</Copy></DetailScreen>;
  const uri = outingPhoto(p);
  const credit = photoCreditLine(p, en);
  const where = `${p.name}, ${p.address}`;
  return (
    <DetailScreen>
      {!!uri && (
        <View style={{ gap: 4 }}>
          <Image source={{ uri }} accessibilityLabel={t(p.photoAlt ?? p.zh, p.en?.photoAlt ?? p.name)} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 20, backgroundColor: c.soft }} contentFit="cover" contentPosition={outingPhotoPosition(p)} transition={150} />
          {!!credit && <Meta>{credit}</Meta>}
        </View>
      )}
      <View style={{ gap: 4 }}>
        <Title kicker={t(p.tag, p.en?.tag)}>{en ? p.name : p.zh}</Title>
        <Meta>{en ? p.zh : p.name} · {distanceLabel(p, en)}</Meta>
      </View>
      <Tags>
        {p.free && <Tag tone="green">{t('免费开放', 'Free')}</Tag>}
        <Tag>{p.indoor ? t('室内', 'Indoor') : t('户外', 'Outdoor')}</Tag>
      </Tags>
      {!!p.description && <Copy>{t(p.description, p.en?.description)}</Copy>}
      <Card>
        <InfoRow icon={<MapPin size={18} color={c.tint} />} label={t('地址 · 点开地图', 'Address · open map')} onPress={() => openMap(where, en)}>{p.address}</InfoRow>
        {!!p.hours && <InfoRow icon={<Clock size={18} color={c.tint} />} label={t('开放时间', 'Hours')}>{t(p.hours, p.en?.hours)}</InfoRow>}
        {!!p.price && <InfoRow icon={<DollarSign size={18} color={c.tint} />} label={t('费用', 'Cost')}>{t(p.price, p.en?.price)}</InfoRow>}
      </Card>
      <Buttons>
        <Button label={t('官方页面', 'Official page')} onPress={() => void openExternal(p.url)} />
        <Button kind="secondary" label={t('导航过去', 'Directions')} onPress={() => openMap(where, en)} />
      </Buttons>
      {!!p.source && p.source !== p.url && <SourceLink href={p.source} label={t('资料来源', 'Source')} />}
      <Meta>{t('开放时间和费用以官方页面为准。', 'Check hours and costs on the official page.')}</Meta>
    </DetailScreen>
  );
}
