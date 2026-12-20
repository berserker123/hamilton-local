import { View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { Clock, DollarSign, MapPin } from 'lucide-react-native';
import { useColors } from '@/constants/theme';
import { Button, Buttons, Card, Copy, DetailScreen, InfoRow, Meta, Section, SourceLink, Tag, Tags, Title } from '@/components/content';
import { useData } from '@/data';
import { occasionLabel, photoPosition, photoUrl } from '@/lib/food';
import { openExternal, openMap } from '@/lib/links';
import { useLang } from '@/lib/i18n';

export default function FoodDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData('food');
  const c = useColors();
  const { t, en } = useLang();
  const p = data.places.find(x => x.id === id);
  if (!p) return <DetailScreen><Title>{t('没找到这家店', 'Place not found')}</Title><Copy muted>{t('请返回列表。', 'Please go back to the list.')}</Copy></DetailScreen>;

  return (
    <DetailScreen>
      {!!photoUrl(p) && <View style={{ gap: 6 }}>
        <Image source={{ uri: photoUrl(p) }} accessibilityLabel={p.name} style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 20, backgroundColor: c.soft }} contentFit="cover" contentPosition={photoPosition(p)} transition={150} />
        <Meta>{t('照片：Hamilton Local 拍摄', 'Photo: Hamilton Local')}</Meta>
      </View>}
      <View style={{ gap: 4 }}>
        <Title kicker={(en ? p.cuisineEn || p.cuisineZh : p.cuisineZh) ?? undefined}>{p.name}</Title>
        {!en && !!p.nameZh && <Meta>{p.nameZh}</Meta>}
      </View>
      {!!p.occasions.length && <Tags>{p.occasions.map(o => <Tag key={o.id} tone="green">{occasionLabel(o.id, en)}</Tag>)}</Tags>}
      <Card>
        <InfoRow icon={<MapPin size={18} color={c.tint} />} label={t('地址 · 点开地图', 'Address · open map')} onPress={() => openMap(`${p.name}, ${p.address}`, en)}>{p.address}</InfoRow>
        {p.hours.map((h, i) => <InfoRow key={i} icon={i === 0 ? <Clock size={18} color={c.tint} /> : null} label={i === 0 ? t('营业时间', 'Hours') : ''} onPress={() => void openExternal(h.url)}>{h.text}</InfoRow>)}
        {!!p.price && <InfoRow icon={<DollarSign size={18} color={c.tint} />} label={t('价格', 'Price')} onPress={() => void openExternal(p.price!.url)}>{p.price.text}</InfoRow>}
      </Card>
      <Buttons>
        <Button label={t('餐厅官网', 'Website')} onPress={() => void openExternal(p.website)} />
        <Button kind="secondary" label={t('导航过去', 'Directions')} onPress={() => openMap(`${p.name}, ${p.address}`, en)} />
      </Buttons>
      {!!p.occasions.length && (
        <Section title={t('适合什么场合', 'Good for')}>
          {p.occasions.map(o => (
            <View key={o.id} style={{ gap: 2 }}>
              <Meta>{occasionLabel(o.id, en)}</Meta>
              <Copy>{t(o.whyZh, o.whyEn)}</Copy>
            </View>
          ))}
        </Section>
      )}
      {!!p.facts.length && (
        <Section title={t('店家资料', 'Facts')} note={t('每条都附来源', 'Every fact sourced')}>
          {p.facts.map((f, i) => (
            <View key={i} style={{ gap: 2 }}>
              <Copy>{t(f.zh, f.en)}</Copy>
              <SourceLink href={f.url} />
            </View>
          ))}
        </Section>
      )}
      <Meta>{t(`资料核对日期：${data.checked}。营业时间和价格以店家为准。`, `Checked ${data.checked}. Hours and prices are set by the business.`)}</Meta>
    </DetailScreen>
  );
}
