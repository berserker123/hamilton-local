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
import { useLang } from '@/lib/i18n';

export default function Talk() {
  const data = useData('talk');
  const c = useColors();
  const { t, lang } = useLang();
  const [board, setBoard] = useState('all');
  const boardName = (id: string) => { const b = data.boards.find(x => x.id === id); return b ? t(b.zh, b.en) : ''; };

  const articles = data.articles.filter(a => isCurrent(a.validUntil)).sort((a, b) => b.published.localeCompare(a.published));
  const news = data.news.filter(n => isCurrent(n.until)).sort((a, b) => b.date.localeCompare(a.date));
  const alerts = data.alerts.filter(a => isCurrent(a.until));
  const options = [
    { id: 'all', label: t('全部', 'All') },
    ...data.boards.filter(b => articles.some(a => a.board === b.id)).map(b => ({ id: b.id, label: t(b.zh, b.en) })),
    ...(news.length ? [{ id: 'news', label: t('短讯', 'News') }] : []),
  ];
  const shown = board === 'all' ? articles : articles.filter(a => a.board === board);
  const boardItem = data.boards.find(b => b.id === board);
  const tagline = boardItem ? t(boardItem.taglineZh, boardItem.taglineEn) : undefined;

  return (
    <TabScreen title="屯里二三事" en="Tron Talk" subtitle={t('屯里大事小事，给你唠明白', 'What’s happening in Hamilton, explained')}>
      {alerts.map(a => (
        <Card key={a.id} onPress={() => void openExternal(a.href)} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={{ width: 38, height: 38, borderRadius: 13, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}><Megaphone size={17} color={c.accent} /></View>
          <Text style={{ flex: 1, color: c.text, fontSize: 14, lineHeight: 20, fontWeight: '600' }}>{t(a.zh, a.en)}</Text>
        </Card>
      ))}
      <Chips options={options} value={board} onChange={setBoard} />
      {board !== 'news' && (
        <Section title={board === 'all' ? t('文章', 'Articles') : boardName(board)} note={tagline}>
          {shown.length ? shown.map(a => <ArticleCard key={a.id} a={a} board={boardName(a.board)} />) : <Empty>{t('这个栏目还没有文章。', 'No articles here yet.')}</Empty>}
        </Section>
      )}
      {(board === 'all' || board === 'news') && !!news.length && (
        <Section title={t('短讯', 'News')}>
          {news.map(n => (
            <Card key={n.id} href={{ pathname: '/talk/[id]', params: { id: n.id } }}>
              <Tags><Tag tone="plain">{n.source}</Tag><Meta>{monthDay(n.date, lang)}</Meta></Tags>
              <CardTitle serif>{t(n.titleZh, n.titleEn)}</CardTitle>
              {!!n.takeZh && <Meta lines={2}>{t(n.takeZh, n.takeEn)}</Meta>}
            </Card>
          ))}
        </Section>
      )}
    </TabScreen>
  );
}

function ArticleCard({ a, board }: { a: Article; board: string }) {
  const { t, lang } = useLang();
  return (
    <Card href={{ pathname: '/talk/[id]', params: { id: a.id } }} style={a.cover ? { padding: 0, overflow: 'hidden' } : undefined}>
      {!!a.cover && <Cover uri={a.cover} label={t(a.coverAltZh || a.titleZh, a.coverAltEn || a.titleEn)} radius={0} />}
      <View style={{ gap: 8, padding: a.cover ? 16 : 0 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Tag tone={BOARD_TONE[a.board] ?? 'green'}>{board}</Tag>
          <Meta>{monthDay(a.published, lang)} · {t(`${readingMinutes(a)}分钟阅读`, `${readingMinutes(a, true)} min read`)}</Meta>
        </View>
        <CardTitle serif>{t(a.titleZh, a.titleEn)}</CardTitle>
        <Meta lines={3}>{t(a.answerZh, a.answerEn)}</Meta>
      </View>
    </Card>
  );
}
