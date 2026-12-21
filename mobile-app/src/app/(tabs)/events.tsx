import { useEffect, useMemo, useState } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import { Card, CardTitle, Chips, Empty, Meta, Section, Tag, Tags, TabScreen } from '@/components/content';
import { useColors } from '@/constants/theme';
import { todayNZ, useData } from '@/data';
import type { EventItem } from '@/data/types';
import { daysBetween, describeDates, isOngoing, monthShort, ongoingLast, shortDay, weekday, weekLabel } from '@/lib/dates';
import { useLang } from '@/lib/i18n';

type Filter = 'all' | 'kids' | 'ongoing' | 'markets' | string;

// Frank 2026-12-21: events on 3+ days get their own chip (天天都有) instead of sitting at the bottom of every day,
// and markets get their own chip instead of a section under the list.
export default function Events() {
  const data = useData('events');
  const days = useMemo(() => daysBetween(data.window.start, data.window.end), [data.window.start, data.window.end]);
  const [today, setToday] = useState(todayNZ);
  const [picked, setFilter] = useState<Filter | null>(null);
  // Coming back to the app on a new day (it stayed open in the background) jumps to that day again.
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active') return;
      const now = todayNZ();
      setToday(prev => { if (prev !== now) setFilter(null); return now; });
    });
    return () => sub.remove();
  }, []);
  const { t, lang } = useLang();
  const c = useColors();
  // Open on the day the app is opened. If the online week hasn't caught up yet, pick the same weekday in that week.
  // The app starts with bundled data and then swaps in the online week, so a picked day that isn't in the
  // current week falls back to the default again (that was the "周一 0 个活动" bug).
  const sameWeekday = days.find(d => new Date(`${d}T12:00:00Z`).getUTCDay() === new Date(`${today}T12:00:00Z`).getUTCDay());
  const defaultDay: Filter = days.includes(today) ? today : sameWeekday ?? days[0] ?? 'all';
  const filter: Filter = picked && (picked.length !== 10 || days.includes(picked)) ? picked : defaultDay;

  // Frank 2026-12-21: open on today (or the first day of the week), 整周 last, every day visible without sideways scrolling.
  const dayOptions = [
    ...days.map(d => ({ id: d, label: d === today ? t('今天', 'Today') : weekday(d, lang), sub: shortDay(d, lang) })),
    { id: 'all', label: t('整周', 'All week') },
  ];
  const ongoing = data.picks.filter(isOngoing);
  const groupOptions = [
    ...(ongoing.length ? [{ id: 'ongoing', label: t('天天都有', 'All week long'), sub: String(ongoing.length) }] : []),
    ...(data.markets.length ? [{ id: 'markets', label: t('市集', 'Markets'), sub: String(data.markets.length) }] : []),
    { id: 'kids', label: t('适合带娃', 'Kid-friendly') },
  ];
  const byDate = (a: EventItem, b: EventItem) => (a.dates?.[0] ?? '').localeCompare(b.dates?.[0] ?? '');
  const isDay = filter !== 'kids' && filter !== 'ongoing' && filter !== 'markets';
  const list = filter === 'markets' ? data.markets
    : filter === 'ongoing' ? [...ongoing].sort(byDate)
    : filter === 'kids' ? data.picks.filter(e => e.family_friendly).sort((a, b) => ongoingLast(a, b) || byDate(a, b))
    : dayList();
  // A day with no one-off events shows that day's all-week events instead of an empty list.
  function dayList() {
    const onDay = (e: EventItem) => filter === 'all' || !!e.dates?.includes(filter);
    const oneOff = data.picks.filter(e => !isOngoing(e) && onDay(e)).sort(byDate);
    return oneOff.length ? oneOff : ongoing.filter(onDay).sort(byDate);
  }
  const n = list.length;
  const dayName = filter === today ? t('今天', 'today') : weekday(filter, lang);
  const heading = filter === 'all' ? t(`整周 ${n} 个活动`, `${n} events this week`)
    : filter === 'kids' ? t(`适合带娃 ${n} 个`, `${n} kid-friendly`)
    : filter === 'ongoing' ? t(`天天都有 ${n} 个`, `${n} running all week`)
    : filter === 'markets' ? t(`市集 ${n} 个`, `${n} markets`)
    : t(`${dayName} ${n} 个活动`, `${n} events ${filter === today ? 'today' : `on ${weekday(filter, 'en')}`}`);
  const ongoingThatDay = isDay && list.some(e => !isOngoing(e)) ? ongoing.filter(e => filter === 'all' || e.dates?.includes(filter)).length : 0;

  return (
    <TabScreen title="本周活动" en="What's On" subtitle={`${weekLabel(data.window, data.week_label_zh, lang)} · ${t('汉密尔顿和周边，时间价格以主办方为准', 'Hamilton and around. Check times and prices with the organiser.')}`}>
      <Chips options={dayOptions} value={filter} onChange={setFilter} wrap />
      <Chips options={groupOptions} value={filter} onChange={setFilter} wrap />
      <Section title={heading} note={filter === 'markets' ? t('开市日期和时间以官网为准', 'Check market days and times on their website') : undefined}>
        {n ? list.map(e => <EventCard key={e.id} item={e} window={data.window} day={filter.length === 10 ? filter : undefined} />) : <Empty>{t('这天没有收录的活动，看看别的日子吧。', 'Nothing listed for this day. Try another day.')}</Empty>}
        {ongoingThatDay > 0 && (
          <Pressable accessibilityRole="button" onPress={() => setFilter('ongoing')} style={{ paddingVertical: 12, alignItems: 'center' }}>
            <Text style={{ color: c.tint, fontSize: 14, fontWeight: '700' }}>{t(`另有 ${ongoingThatDay} 个天天都有的活动 →`, `${ongoingThatDay} more running all week →`)}</Text>
          </Pressable>
        )}
      </Section>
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
