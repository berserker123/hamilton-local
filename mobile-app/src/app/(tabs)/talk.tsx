import { useState } from 'react';
import { Text, View } from 'react-native';
import { Megaphone } from 'lucide-react-native';
import { Card, CardTitle, Chips, Cover, Empty, Meta, Section, Tag, Tags, TabScreen } from '@/components/content';
import { useColors } from '@/constants/theme';
import { isCurrent, useData } from '@/data';
import type { Article } from '@/data/types';
import { monthDay } from '@/lib/dates';
import { openExternal } from '@/lib/links';
import { BOARD_TONE, readingMinutes } from '@/lib/talk';

export default function Talk() {
  const data = useData('talk');
  const c = useColors();
  const [board, setBoard] = useState('all');
  const boardName = (id: string) => data.boards.find(b => b.id === id)?.zh ?? '';

  const articles = data.articles.filter(a => isCurrent(a.validUntil)).sort((a, b) => b.published.localeCompare(a.published));
  const news = data.news.filter(n => isCurrent(n.until)).sort((a, b) => b.date.localeCompare(a.date));
  const alerts = data.alerts.filter(a => isCurrent(a.until));
  const options = [
    { id: 'all', label: '全部' },
    ...data.boards.filter(b => articles.some(a => a.board === b.id)).map(b => ({ id: b.id, label: b.zh })),
    ...(news.length ? [{ id: 'news', label: '短讯' }] : []),
  ];
  const shown = board === 'all' ? articles : articles.filter(a => a.board === board);
  const tagline = data.boards.find(b => b.id === board)?.taglineZh;

  return (
    <TabScreen title="屯里二三事" en="Tron Talk" subtitle="屯里大事小事，给你唠明白">
      {alerts.map(a => (
        <Card key={a.id} onPress={() => void openExternal(a.href)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={{ width: 38, height: 38, borderRadius: 13, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}><Megaphone size={17} color={c.accent} /></View>
          <Text style={{ flex: 1, color: c.text, fontSize: 14, lineHeight: 20, fontWeight: '600' }}>{a.zh}</Text>
        </Card>
      ))}
      <Chips options={options} value={board} onChange={setBoard} />
      {board !== 'news' && (
        <Section title={board === 'all' ? '文章' : boardName(board)} note={tagline}>
          {shown.length ? shown.map(a => <ArticleCard key={a.id} a={a} board={boardName(a.board)} />) : <Empty>这个栏目还没有文章。</Empty>}
        </Section>
      )}
      {(board === 'all' || board === 'news') && !!news.length && (
        <Section title="短讯">
          {news.map(n => (
            <Card key={n.id} href={{ pathname: '/talk/[id]', params: { id: n.id } }}>
              <Tags><Tag tone="plain">{n.source}</Tag><Meta>{monthDay(n.date)}</Meta></Tags>
              <CardTitle serif>{n.titleZh}</CardTitle>
              {!!n.takeZh && <Meta lines={2}>{n.takeZh}</Meta>}
            </Card>
          ))}
        </Section>
      )}
    </TabScreen>
  );
}

function ArticleCard({ a, board }: { a: Article; board: string }) {
  return (
    <Card href={{ pathname: '/talk/[id]', params: { id: a.id } }} style={a.cover ? { padding: 0, overflow: 'hidden' } : undefined}>
      {!!a.cover && <Cover uri={a.cover} label={a.coverAltZh || a.titleZh} radius={0} />}
      <View style={{ gap: 8, padding: a.cover ? 16 : 0 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Tag tone={BOARD_TONE[a.board] ?? 'green'}>{board}</Tag>
          <Meta>{monthDay(a.published)} · {readingMinutes(a)}分钟阅读</Meta>
        </View>
        <CardTitle serif>{a.titleZh}</CardTitle>
        <Meta lines={3}>{a.answerZh}</Meta>
      </View>
    </Card>
  );
}
