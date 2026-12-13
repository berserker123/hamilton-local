import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Card, CardTitle, Chips, Empty, Meta, Section, Tag, Tags, TabScreen } from '@/components/content';
import { useColors } from '@/constants/theme';
import { todayNZ, useData } from '@/data';
import type { EventItem } from '@/data/types';
import { daysBetween, describeDates, monthShort, ongoingLast, shortDay, weekday, weekLabel } from '@/lib/dates';
import { useLang } from '@/lib/i18n';

type Filter = 'all' | 'kids' | string;

export default function Events() {
  const data = useData('events');
  const days = useMemo(() => daysBetween(data.window.start, data.window.end), [data.window.start, data.window.end]);
  const today = todayNZ();
  const { t, lang } = useLang();
  const [filter, setFilter] = useState<Filter>(days.includes(today) ? today : 'all');

  const options = [
    { id: 'all', label: t('整周', 'All week') },
    ...days.map(d => ({ id: d, label: d === today ? t('今天', 'Today') : weekday(d, lang), sub: shortDay(d, lang) })),
    { id: 'kids', label: t('适合带娃', 'Kid-friendly') },
  ];
  const picks = data.picks
    .filter(e => filter === 'all' || (filter === 'kids' ? e.family_friendly : e.dates?.includes(filter)))
    .sort((a, b) => ongoingLast(a, b) || (a.dates?.[0] ?? '').localeCompare(b.dates?.[0] ?? ''));
  const n = picks.length;
  const heading = filter === 'all' ? t(`整周 ${n} 个活动`, `${n} events this week`) : filter === 'kids' ? t(`适合带娃 ${n} 个`, `${n} kid-friendly`) : t(`${filter === today ? '今天' : weekday(filter)} ${n} 个活动`, `${n} events ${filter === today ? 'today' : `on ${weekday(filter, 'en')}`}`);

  return (
    <TabScreen title="本周活动" en="What's On" subtitle={`${weekLabel(data.window, data.week_label_zh, lang)} · ${t('汉密尔顿和周边，时间价格以主办方为准', 'Hamilton and around. Check times and prices with the organiser.')}`}>
      <Chips options={options} value={filter} onChange={setFilter} />
      <Section title={heading}>
        {picks.length ? picks.map(e => <EventCard key={e.id} item={e} window={data.window} day={filter.length === 10 ? filter : undefined} />) : <Empty>{t('这天没有收录的活动，看看别的日子吧。', 'Nothing listed for this day. Try another day.')}</Empty>}
      </Section>
      {!!data.markets.length && (
        <Section title={t('市集', 'Markets')} note={t('开市日期和时间以官网为准', 'Check market days and times on their website')}>
          {data.markets.map(e => <EventCard key={e.id} item={e} window={data.window} />)}
        </Section>
      )}
    </TabScreen>
  );
}

function EventCard({ item, window, day }: { item: EventItem; window: { start: string; end: string }; day?: string }) {
  const c = useColors();
  const { t, lang, en } = useLang();
  const first = day ?? item.dates?.[0];
  const where = [item.venue, item.town].filter(Boolean).join(' · ');
  const price = (en ? item.price_en || item.price_zh : item.price_zh) ?? '';
  return (
    <Card href={{ pathname: '/events/[id]', params: { id: item.id } }} style={{ flexDirection: 'row', gap: 14 }}>
      <View style={{ width: 52, alignItems: 'center', paddingVertical: 8, borderRadius: 16, backgroundColor: first ? c.soft : c.kowhaiSoft, alignSelf: 'flex-start' }}>
        {first ? (
          <>
            <Text style={{ color: c.tint, fontSize: 11, fontWeight: '700' }}>{weekday(first, lang)}</Text>
            <Text style={{ color: c.tint, fontSize: 20, fontWeight: '800' }}>{Number(first.slice(8))}</Text>
            <Text style={{ color: c.tint, fontSize: 10 }}>{monthShort(first, lang)}</Text>
          </>
        ) : <Text style={{ color: c.kowhai, fontSize: 12, fontWeight: '800', paddingVertical: 10 }}>{t('市集', 'Market')}</Text>}
      </View>
      <View style={{ flex: 1, gap: 5 }}>
        <CardTitle lines={2}>{en ? item.title_en || item.title_zh : item.title_zh || item.title_en}</CardTitle>
        <Meta lines={1}>{[describeDates(item.dates, window, lang), item.time].filter(Boolean).join(' · ')}</Meta>
        {!!where && <Meta lines={1}>{where}</Meta>}
        {(price || item.family_friendly) && (
          <Tags>
            {!!price && <Tag tone="green">{price.length > (en ? 24 : 14) ? `${price.slice(0, en ? 24 : 14)}…` : price}</Tag>}
            {item.family_friendly && <Tag tone="kowhai">{t('适合带娃', 'Kid-friendly')}</Tag>}
          </Tags>
        )}
      </View>
    </Card>
  );
}
