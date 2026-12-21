import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight, Dices, Map as MapIcon, Megaphone } from 'lucide-react-native';
import { Card, CardTitle, Meta, Section, Tag, Tags, TabScreen } from '@/components/content';
import { WindowHero } from '@/components/window-hero';
import { Serif, shadow, useColors } from '@/constants/theme';
import { isCurrent, todayNZ, useData } from '@/data';
import { describeDates, monthDay, ongoingLast, weekday, weekLabel } from '@/lib/dates';
import { useLang } from '@/lib/i18n';
import { openExternal } from '@/lib/links';
import { BOARD_TONE, readingMinutes } from '@/lib/talk';

export default function Home() {
  const c = useColors();
  const events = useData('events');
  const food = useData('food');
  const talk = useData('talk');
  const today = todayNZ();
  const { t, lang, en } = useLang();

  // 首页提醒位：二三事里最新的 2 条短讯（过期的不算）
  const latestNews = talk.news.filter(n => isCurrent(n.until)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 2);
  const inWeek = today >= events.window.start && today <= events.window.end;
  const todays = inWeek ? events.picks.filter(e => e.dates?.includes(today)) : events.picks;
  const featured = [...todays].sort((a, b) => ongoingLast(a, b) || Number(!!b.family_friendly) - Number(!!a.family_friendly)).slice(0, 8);
  const articles = talk.articles.filter(a => isCurrent(a.validUntil)).sort((a, b) => b.published.localeCompare(a.published)).slice(0, 3);
  const boardName = (id: string) => { const b = talk.boards.find(x => x.id === id); return b ? t(b.zh, b.en) : ''; };

  const price = (e: (typeof events.picks)[number]) => (en ? e.price_en || e.price_zh : e.price_zh) ?? '';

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
            <Tags><Tag tone="accent">{t('短讯', 'News')}</Tag><Meta>{monthDay(n.date, lang)} · {n.source}</Meta></Tags>
            <Text style={{ color: c.text, fontSize: 14, fontWeight: '700', lineHeight: 20 }} numberOfLines={2}>{t(n.titleZh, n.titleEn)}</Text>
            {!!n.takeZh && <Meta lines={1}>{t(n.takeZh, n.takeEn)}</Meta>}
          </View>
          <ChevronRight size={18} color={c.secondary} />
        </Card>
      ))}

      <Section title={inWeek ? t(`今天 ${weekday(today)} 有什么活动`, `On today (${weekday(today, 'en')})`) : `${t('本周活动', 'This week')} · ${weekLabel(events.window, events.week_label_zh, lang)}`} action={t('看整周', 'Whole week')} href="/events">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12, paddingBottom: 6 }}>
          {featured.map(e => (
            <Card key={e.id} href={{ pathname: '/events/[id]', params: { id: e.id } }} style={{ width: 230, height: 172 }}>
              <View style={{ height: 22, flexDirection: 'row', gap: 6, overflow: 'hidden' }}>{!!price(e) && <Tag tone="green">{price(e).length > (en ? 18 : 10) ? `${price(e).slice(0, en ? 18 : 10)}…` : price(e)}</Tag>}{e.family_friendly && <Tag tone="kowhai">{t('适合带娃', 'Kid-friendly')}</Tag>}</View>
              <View style={{ height: 46, justifyContent: 'center' }}><CardTitle lines={2}>{en ? e.title_en || e.title_zh : e.title_zh || e.title_en}</CardTitle></View>
              <Meta lines={1}>{[describeDates(e.dates, events.window, lang), e.time].filter(Boolean).join(' · ') || ' '}</Meta>
              <Meta lines={1}>{e.venue || ' '}</Meta>
            </Card>
          ))}
        </ScrollView>
      </Section>

      <View style={[{ borderRadius: 26, overflow: 'hidden' }, shadow(c, 1.4)]}>
        <LinearGradient colors={['#E0752A', '#C85A32']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 20, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ gap: 4, flex: 1 }}>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '700' }}>{t(`屯里食堂 · ${food.places.length} 家`, `Tron Eats · ${food.places.length} places`)}</Text>
              <Text style={{ color: '#fff', fontFamily: Serif, fontSize: 22, fontWeight: '700' }}>{t('今天没主意？摇一个', 'No idea what to eat?')}</Text>
            </View>
            <View style={{ width: 52, height: 52, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
              <Dices size={26} color="#fff" />
            </View>
          </View>
          <Text onPress={pickOne} accessibilityRole="button" style={{ alignSelf: 'flex-start', backgroundColor: '#fff', color: '#C85A32', fontWeight: '800', fontSize: 14, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, overflow: 'hidden' }}>{t('帮我选一家', 'Pick one for me')}</Text>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>{t('按场合找地方吃饭，不打分，每条都附来源。', 'Find a place by occasion. No ratings, every fact sourced.')}</Text>
        </LinearGradient>
      </View>

      {/* Frank 2026-12-21: Waikato Hex Map from the website, opened in the in-app browser. */}
      <Pressable accessibilityRole="button" onPress={() => void openExternal(`/play/waikato/?lang=${lang}`)} style={[{ borderRadius: 26, overflow: 'hidden' }, shadow(c, 1.4)]}>
        <LinearGradient colors={['#1F3A5F', '#14263F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 20, gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <View style={{ gap: 4, flex: 1 }}>
              <Text style={{ color: '#E9C46A', fontSize: 12, fontWeight: '700' }}>{t('Waikato 地图', 'Waikato Hex Map')}</Text>
              <Text style={{ color: '#fff', fontFamily: Serif, fontSize: 22, fontWeight: '700' }}>{t('像玩游戏一样看怀卡托', 'Waikato, drawn like a strategy game')}</Text>
            </View>
            <View style={{ width: 52, height: 52, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}>
              <MapIcon size={26} color="#fff" />
            </View>
          </View>
          <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>{t('点各个城镇看人口、收入和工作，还能按森林、农田给地图上色。', 'Tap a town for its people, incomes and jobs, or colour the map by forest and farmland.')}</Text>
        </LinearGradient>
      </Pressable>

      <Section title={t('屯里二三事', 'Tron Talk')} action={t('全部文章', 'All articles')} href="/talk">
        {articles.map(a => (
          <Card key={a.id} href={{ pathname: '/talk/[id]', params: { id: a.id } }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Tag tone={BOARD_TONE[a.board] ?? 'green'}>{boardName(a.board)}</Tag>
              <Meta>{monthDay(a.published, lang)} · {t(`${readingMinutes(a)}分钟阅读`, `${readingMinutes(a, true)} min read`)}</Meta>
            </View>
            <CardTitle serif lines={2}>{t(a.titleZh, a.titleEn)}</CardTitle>
            <Meta lines={2}>{t(a.answerZh, a.answerEn)}</Meta>
          </Card>
        ))}
      </Section>
    </TabScreen>
  );
}
