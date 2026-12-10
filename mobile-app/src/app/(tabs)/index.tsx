import { ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight, Dices, Megaphone } from 'lucide-react-native';
import { Card, CardTitle, Meta, Section, Tag, Tags, TabScreen } from '@/components/content';
import { HoursCard } from '@/components/hours-card';
import { WindowHero } from '@/components/window-hero';
import { Serif, shadow, useColors } from '@/constants/theme';
import { isCurrent, todayNZ, useData } from '@/data';
import { describeDates, monthDay, weekday } from '@/lib/dates';
import { BOARD_TONE, readingMinutes } from '@/lib/talk';

export default function Home() {
  const c = useColors();
  const events = useData('events');
  const food = useData('food');
  const talk = useData('talk');
  const today = todayNZ();

  // 首页提醒位：二三事里最新的 2 条短讯（过期的不算）
  const latestNews = talk.news.filter(n => isCurrent(n.until)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 2);
  const inWeek = today >= events.window.start && today <= events.window.end;
  const todays = inWeek ? events.picks.filter(e => e.dates?.includes(today)) : events.picks;
  const featured = [...todays].sort((a, b) => Number(!!b.family_friendly) - Number(!!a.family_friendly)).slice(0, 8);
  const articles = talk.articles.filter(a => isCurrent(a.validUntil)).sort((a, b) => b.published.localeCompare(a.published)).slice(0, 3);
  const boardName = (id: string) => talk.boards.find(b => b.id === id)?.zh ?? '';

  const pickOne = () => {
    const p = food.places[Math.floor(Math.random() * food.places.length)];
    if (p) router.push({ pathname: '/food/[id]', params: { id: p.id } });
  };

  return (
    <TabScreen hideTitle>
      <WindowHero />

      {latestNews.map(n => (
        <Card key={n.id} href={{ pathname: '/talk/[id]', params: { id: n.id } }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }}>
          <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Megaphone size={18} color={c.accent} />
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Tags><Tag tone="accent">短讯</Tag><Meta>{monthDay(n.date)} · {n.source}</Meta></Tags>
            <Text style={{ color: c.text, fontSize: 14, fontWeight: '700', lineHeight: 20 }} numberOfLines={2}>{n.titleZh}</Text>
            {!!n.takeZh && <Meta lines={1}>{n.takeZh}</Meta>}
          </View>
          <ChevronRight size={18} color={c.secondary} />
        </Card>
      ))}

      <HoursCard />

      <Section title={inWeek ? `今天 ${weekday(today)} 有什么活动` : `本周活动 · ${events.week_label_zh}`} action="看整周" href="/events">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12, paddingBottom: 6 }}>
          {featured.map(e => (
            <Card key={e.id} href={{ pathname: '/events/[id]', params: { id: e.id } }} style={{ width: 230, height: 172 }}>
              <View style={{ height: 22, flexDirection: 'row', gap: 6, overflow: 'hidden' }}>{!!e.price_zh && <Tag tone="green">{e.price_zh.length > 10 ? `${e.price_zh.slice(0, 10)}…` : e.price_zh}</Tag>}{e.family_friendly && <Tag tone="kowhai">适合带娃</Tag>}</View>
              <View style={{ height: 46, justifyContent: 'center' }}><CardTitle lines={2}>{e.title_zh || e.title_en}</CardTitle></View>
              <Meta lines={1}>{[describeDates(e.dates, events.window), e.time].filter(Boolean).join(' · ') || ' '}</Meta>
              <Meta lines={1}>{e.venue || ' '}</Meta>
            </Card>
          ))}
        </ScrollView>
      </Section>

      <View style={[{ borderRadius: 26, overflow: 'hidden' }, shadow(c, 1.4)]}>
        <LinearGradient colors={['#E0752A', '#C85A32']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 20, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ gap: 4, flex: 1 }}>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '700' }}>屯里食堂 · {food.places.length} 家</Text>
              <Text style={{ color: '#fff', fontFamily: Serif, fontSize: 22, fontWeight: '700' }}>今天没主意？摇一个</Text>
            </View>
            <View style={{ width: 52, height: 52, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
              <Dices size={26} color="#fff" />
            </View>
          </View>
          <Text onPress={pickOne} accessibilityRole="button" style={{ alignSelf: 'flex-start', backgroundColor: '#fff', color: '#C85A32', fontWeight: '800', fontSize: 14, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, overflow: 'hidden' }}>帮我选一家</Text>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>按场合找地方吃饭，不打分，每条都附来源。</Text>
        </LinearGradient>
      </View>

      <Section title="屯里二三事" action="全部文章" href="/talk">
        {articles.map(a => (
          <Card key={a.id} href={{ pathname: '/talk/[id]', params: { id: a.id } }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Tag tone={BOARD_TONE[a.board] ?? 'green'}>{boardName(a.board)}</Tag>
              <Meta>{monthDay(a.published)} · {readingMinutes(a)}分钟阅读</Meta>
            </View>
            <CardTitle serif lines={2}>{a.titleZh}</CardTitle>
            <Meta lines={2}>{a.answerZh}</Meta>
          </Card>
        ))}
      </Section>
    </TabScreen>
  );
}
