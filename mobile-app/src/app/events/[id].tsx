import { Stack, useLocalSearchParams } from 'expo-router';
import { Button, Buttons, Callout, Card, Copy, DetailScreen, InfoRow, Tag, Tags, Title } from '@/components/content';
import { useData } from '@/data';
import { describeDates } from '@/lib/dates';
import { openExternal, openMap } from '@/lib/links';

export default function EventDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData('events');
  const item = [...data.picks, ...data.markets].find(e => e.id === id);
  if (!item) return <DetailScreen><Title>没找到这个活动</Title><Copy muted>可能已经下架了，请返回列表。</Copy></DetailScreen>;

  const title = item.title_zh || item.title_en || '';
  const isMarket = data.markets.some(m => m.id === item.id);
  const where = [item.venue, item.town].filter(Boolean).join(', ');
  const note = item.notes_zh || item.description_zh;
  return (
    <DetailScreen>
      <Stack.Screen options={{ title: isMarket ? '市集' : '活动' }} />
      <Title kicker={isMarket ? '市集' : data.week_label_zh}>{title}</Title>
      {item.family_friendly && <Tags><Tag tone="green">适合带娃</Tag></Tags>}
      <Card>
        {!!item.dates?.length && <InfoRow icon="📅" label="日期">{describeDates(item.dates, data.window)}</InfoRow>}
        {!!item.time && <InfoRow icon="🕒" label="时间">{item.time}</InfoRow>}
        {!!where && <InfoRow icon="📍" label="地点（点开地图）" onPress={() => openMap(where)}>{where}</InfoRow>}
        {!!(item.price_zh || item.price_en) && <InfoRow icon="🎟️" label="价格">{item.price_zh || item.price_en}</InfoRow>}
      </Card>
      {!!note && <Callout title="要知道的"><Copy>{note}</Copy></Callout>}
      <Buttons>
        {!!item.source_url && <Button label="查看官方信息" onPress={() => void openExternal(item.source_url!)} />}
        {!!where && <Button kind="secondary" label="导航过去" onPress={() => openMap(where)} />}
      </Buttons>
      <Copy muted style={{ fontSize: 13 }}>时间和价格以主办方官网为准。</Copy>
    </DetailScreen>
  );
}
