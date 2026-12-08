import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Card, CardTitle, Chips, Empty, Meta, Section, Tag, Tags, TabScreen } from '@/components/content';
import { useColors } from '@/constants/theme';
import { todayNZ, useData } from '@/data';
import type { EventItem } from '@/data/types';
import { daysBetween, describeDates, shortDay, weekday } from '@/lib/dates';

type Filter = 'all' | 'kids' | string;

export default function Events() {
  const data = useData('events');
  const days = useMemo(() => daysBetween(data.window.start, data.window.end), [data.window.start, data.window.end]);
  const today = todayNZ();
  const [filter, setFilter] = useState<Filter>(days.includes(today) ? today : 'all');

  const options = [
    { id: 'all', label: '整周' },
    ...days.map(d => ({ id: d, label: d === today ? '今天' : weekday(d), sub: shortDay(d) })),
    { id: 'kids', label: '适合带娃' },
  ];
  const picks = data.picks
    .filter(e => filter === 'all' || (filter === 'kids' ? e.family_friendly : e.dates?.includes(filter)))
    .sort((a, b) => (a.dates?.[0] ?? '').localeCompare(b.dates?.[0] ?? ''));
  const heading = filter === 'all' ? `整周 ${picks.length} 个活动` : filter === 'kids' ? `适合带娃 ${picks.length} 个` : `${filter === today ? '今天' : weekday(filter)} ${picks.length} 个活动`;

  return (
    <TabScreen title="本周活动" en="What's On" subtitle={`${data.week_label_zh} · 汉密尔顿和周边，时间价格以主办方为准`}>
      <Chips options={options} value={filter} onChange={setFilter} />
      <Section title={heading}>
        {picks.length ? picks.map(e => <EventCard key={e.id} item={e} window={data.window} day={filter.length === 10 ? filter : undefined} />) : <Empty>这天没有收录的活动，看看别的日子吧。</Empty>}
      </Section>
      {!!data.markets.length && (
        <Section title="市集" note="开市日期和时间以官网为准">
          {data.markets.map(e => <EventCard key={e.id} item={e} window={data.window} />)}
        </Section>
      )}
    </TabScreen>
  );
}

function EventCard({ item, window, day }: { item: EventItem; window: { start: string; end: string }; day?: string }) {
  const c = useColors();
  const first = day ?? item.dates?.[0];
  const where = [item.venue, item.town].filter(Boolean).join(' · ');
  return (
    <Card href={{ pathname: '/events/[id]', params: { id: item.id } }} style={{ flexDirection: 'row', gap: 14 }}>
      <View style={{ width: 52, alignItems: 'center', paddingVertical: 8, borderRadius: 16, backgroundColor: first ? c.soft : c.kowhaiSoft, alignSelf: 'flex-start' }}>
        {first ? (
          <>
            <Text style={{ color: c.tint, fontSize: 11, fontWeight: '700' }}>{weekday(first)}</Text>
            <Text style={{ color: c.tint, fontSize: 20, fontWeight: '800' }}>{Number(first.slice(8))}</Text>
            <Text style={{ color: c.tint, fontSize: 10 }}>{Number(first.slice(5, 7))}月</Text>
          </>
        ) : <Text style={{ color: c.kowhai, fontSize: 12, fontWeight: '800', paddingVertical: 10 }}>市集</Text>}
      </View>
      <View style={{ flex: 1, gap: 5 }}>
        <CardTitle lines={2}>{item.title_zh || item.title_en}</CardTitle>
        <Meta lines={1}>{[describeDates(item.dates, window), item.time].filter(Boolean).join(' · ')}</Meta>
        {!!where && <Meta lines={1}>{where}</Meta>}
        {(item.price_zh || item.family_friendly) && (
          <Tags>
            {!!item.price_zh && <Tag tone="green">{item.price_zh.length > 14 ? `${item.price_zh.slice(0, 14)}…` : item.price_zh}</Tag>}
            {item.family_friendly && <Tag tone="kowhai">适合带娃</Tag>}
          </Tags>
        )}
      </View>
    </Card>
  );
}
