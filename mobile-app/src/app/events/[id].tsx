import { Stack, useLocalSearchParams } from 'expo-router';
import { CalendarDays, Clock, MapPin, Ticket } from 'lucide-react-native';
import { useColors } from '@/constants/theme';
import { Button, Buttons, Callout, Card, Copy, DetailScreen, InfoRow, Tag, Tags, Title } from '@/components/content';
import { useData } from '@/data';
import { describeDates, weekLabel } from '@/lib/dates';
import { useLang } from '@/lib/i18n';
import { openExternal, openMap } from '@/lib/links';

export default function EventDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData('events');
  const c = useColors();
  const { t, lang, en } = useLang();
  const item = [...data.picks, ...data.markets].find(e => e.id === id);
  if (!item) return <DetailScreen><Title>{t('没找到这个活动', 'Event not found')}</Title><Copy muted>{t('可能已经下架了，请返回列表。', 'It may have been removed. Please go back to the list.')}</Copy></DetailScreen>;

  const title = (en ? item.title_en || item.title_zh : item.title_zh || item.title_en) || '';
  const isMarket = data.markets.some(m => m.id === item.id);
  const where = [item.venue, item.town].filter(Boolean).join(', ');
  const note = en ? item.notes_en || item.description_en : item.notes_zh || item.description_zh;
  const price = en ? item.price_en || item.price_zh : item.price_zh || item.price_en;
  return (
    <DetailScreen>
      <Stack.Screen options={{ title: isMarket ? t('市集', 'Market') : t('活动', 'Event') }} />
      <Title kicker={isMarket ? t('市集', 'Market') : weekLabel(data.window, data.week_label_zh, lang)}>{title}</Title>
      {item.family_friendly && <Tags><Tag tone="kowhai">{t('适合带娃', 'Kid-friendly')}</Tag></Tags>}
      <Card>
        {!!item.dates?.length && <InfoRow icon={<CalendarDays size={18} color={c.tint} />} label={t('日期', 'Date')}>{describeDates(item.dates, data.window, lang)}</InfoRow>}
        {!!item.time && <InfoRow icon={<Clock size={18} color={c.tint} />} label={t('时间', 'Time')}>{item.time}</InfoRow>}
        {!!where && <InfoRow icon={<MapPin size={18} color={c.tint} />} label={t('地点 · 点开地图', 'Where · open map')} onPress={() => openMap(where, en)}>{where}</InfoRow>}
        {!!price && <InfoRow icon={<Ticket size={18} color={c.tint} />} label={t('价格', 'Price')}>{price}</InfoRow>}
      </Card>
      {!!note && <Callout title={t('要知道的', 'Good to know')}><Copy>{note}</Copy></Callout>}
      <Buttons>
        {!!item.source_url && <Button label={t('查看官方信息', 'Official details')} onPress={() => void openExternal(item.source_url!)} />}
        {!!where && <Button kind="secondary" label={t('导航过去', 'Directions')} onPress={() => openMap(where, en)} />}
      </Buttons>
      <Copy muted style={{ fontSize: 13 }}>{t('时间和价格以主办方官网为准。', 'Check times and prices on the organiser’s website.')}</Copy>
    </DetailScreen>
  );
}
