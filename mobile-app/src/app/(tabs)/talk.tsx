import { useState } from 'react';
import { Text, View } from 'react-native';
import { Card, CardTitle, Chips, Cover, Empty, Meta, Section, Tag, Tags, TabScreen } from '@/components/content';
import { useColors } from '@/constants/theme';
import { isCurrent, useData } from '@/data';
import type { Article } from '@/data/types';
import { monthDay } from '@/lib/dates';
import { openExternal } from '@/lib/links';

export default function Talk() {
  const data = useData('talk');
  const c = useColors();
  const [board, setBoard] = useState('all');
  const boardName = (id: string) => data.boards.find(b => b.id === id)?.zh ?? '';

  const articles = data.articles
    .filter(a => isCurrent(a.validUntil))
    .sort((a, b) => b.published.localeCompare(a.published));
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
    <TabScreen title="屯里二三事" subtitle="汉密尔顿的生活攻略、市政大白话和本地短讯">
      {alerts.map(a => (
        <Card key={a.id} onPress={() => void openExternal(a.href)} style={{ backgroundColor: c.soft, borderColor: c.tint }}>
          <Text style={{ color: c.tint, fontWeight: '700', fontSize: 13 }}>📣 提醒</Text>
          <Text style={{ color: c.text, fontSize: 15, lineHeight: 22 }}>{a.zh}</Text>
        </Card>
      ))}
      <Chips options={options} value={board} onChange={setBoard} />
      {board !== 'news' && (
        <Section title={board === 'all' ? '文章' : boardName(board)} note={tagline}>
          {shown.length ? shown.map(a => <ArticleCard key={a.id} a={a} board={boardName(a.board)} />) : <Empty>这个栏目还没有文章。</Empty>}
        </Section>
      )}
      {(board === 'all' || board === 'news') && !!news.length && (
        <Section title="短讯" note="本地新闻，一句话告诉你跟你有什么关系">
          {news.map(n => (
            <Card key={n.id} href={{ pathname: '/talk/[id]', params: { id: n.id } }}>
              <Meta>{monthDay(n.date)} · {n.source}</Meta>
              <CardTitle>{n.titleZh}</CardTitle>
              {!!n.takeZh && <Meta lines={2}>{n.takeZh}</Meta>}
            </Card>
          ))}
        </Section>
      )}
    </TabScreen>
  );
}

function ArticleCard({ a, board }: { a: Article; board: string }) {
  const c = useColors();
  return (
    <Card href={{ pathname: '/talk/[id]', params: { id: a.id } }} style={a.cover ? { padding: 0, overflow: 'hidden' } : undefined}>
      {!!a.cover && <Cover uri={a.cover} label={a.coverAltZh || a.titleZh} radius={0} />}
      <View style={{ gap: 8, padding: a.cover ? 16 : 0 }}>
        <Tags>
          {!!board && <Tag tone="green">{board}</Tag>}
          {!!a.kickerZh && <Tag>{a.kickerZh}</Tag>}
        </Tags>
        <CardTitle>{a.titleZh}</CardTitle>
        <Text numberOfLines={3} style={{ color: c.secondary, fontSize: 14, lineHeight: 21 }}>{a.answerZh}</Text>
        <Meta>{monthDay(a.published)}</Meta>
      </View>
    </Card>
  );
}
