import { Pressable, ScrollView, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import Markdown from 'react-native-markdown-display';
import { Bullets, Button, Buttons, Callout, Card, Copy, Cover, DetailScreen, Meta, Section, Title } from '@/components/content';
import { Serif, useColors, type Palette } from '@/constants/theme';
import { isCurrent, useData } from '@/data';
import { monthDay } from '@/lib/dates';
import { openExternal, share } from '@/lib/links';
import { readingMinutes } from '@/lib/talk';

export default function TalkDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData('talk');
  const c = useColors();
  const article = data.articles.find(a => a.id === id);
  const news = data.news.find(n => n.id === id);

  if (article) {
    const board = data.boards.find(b => b.id === article.board)?.zh;
    const path = `/talk/${article.id}/`;
    return (
      <DetailScreen>
        <Stack.Screen options={{ title: board ?? '屯里二三事', headerRight: () => <ShareButton onPress={() => share(article.titleZh, path)} /> }} />
        <Cover uri={article.cover} label={article.coverAltZh || article.titleZh} />
        <Title kicker={article.kickerZh || board}>{article.titleZh}</Title>
        <Meta>{monthDay(article.published)}发布 · {monthDay(article.checked)}核对 · {readingMinutes(article)}分钟阅读</Meta>
        {!isCurrent(article.validUntil) && <Callout title="注意"><Copy>这篇内容已过有效期，请以官方信息为准。</Copy></Callout>}
        <Callout title="先说结论"><Copy>{article.answerZh}</Copy></Callout>
        {!!article.whoZh && <Meta>适合谁看：{article.whoZh}</Meta>}
        {!!article.statsZh?.length && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {article.statsZh.map(([label, value, note], i) => (
              <Card key={i} style={{ flexBasis: '46%', flexGrow: 1 }}>
                <Meta>{label}</Meta>
                <Text style={{ color: c.tint, fontSize: 24, fontWeight: '800' }}>{value}</Text>
                {!!note && <Meta>{note}</Meta>}
              </Card>
            ))}
          </View>
        )}
        {article.markdown ? (
          <Markdown style={markdownStyles(c)} rules={{ table: (node, children) => <ScrollView key={node.key} horizontal style={{ marginVertical: 10 }}><View style={{ borderWidth: 1, borderColor: c.border, borderRadius: 8}}>{children}</View></ScrollView> }}
            onLinkPress={url => { void openExternal(url); return false; }}>
            {stripTitle(article.markdown)}
          </Markdown>
        ) : (
          <>
            {!!article.factsZh?.length && <Section title={article.factsTitleZh || '要点'}><Bullets items={article.factsZh} /></Section>}
            {!!article.actionsZh?.length && <Section title={article.actionsTitleZh || '怎么做'}><Bullets items={article.actionsZh} /></Section>}
          </>
        )}
        {!!article.noteZh && <Callout tone="kowhai" title="提示"><Copy>{article.noteZh}</Copy></Callout>}
        {article.prompts?.map((p, i) => (
          <Section key={i} title={p.titleZh} note="长按文字可以复制">
            <Card><Text selectable style={{ color: c.text, fontSize: 14, lineHeight: 21, fontFamily: 'monospace' }}>{p.text}</Text></Card>
          </Section>
        ))}
        <Buttons>
          {!!article.cta && <Button label={article.cta.zh} onPress={() => void openExternal(article.cta!.href)} />}
          <Button kind="secondary" label="分享给朋友" onPress={() => share(article.titleZh, path)} />
        </Buttons>
        {!!article.sources?.length && (
          <Section title="资料来源">
            {article.sources.map(s => <Text key={s.url} accessibilityRole="link" onPress={() => void openExternal(s.url)} style={{ color: c.tint, fontSize: 14, lineHeight: 21 }}>{s.label} ↗</Text>)}
          </Section>
        )}
      </DetailScreen>
    );
  }

  if (news && isCurrent(news.until)) {
    return (
      <DetailScreen>
        <Stack.Screen options={{ title: '短讯' }} />
        <Meta>{monthDay(news.date)} · {news.source}</Meta>
        <Title>{news.titleZh}</Title>
        <Copy>{news.bodyZh}</Copy>
        {!!news.takeZh && <Callout title="跟你有关的"><Copy>{news.takeZh}</Copy></Callout>}
        <Buttons><Button kind="secondary" label={`看原文（${news.source}）`} onPress={() => void openExternal(news.url)} /></Buttons>
      </DetailScreen>
    );
  }

  return <DetailScreen><Title>没找到这篇</Title><Copy muted>内容可能已经过期，请返回列表。</Copy></DetailScreen>;
}

function ShareButton({ onPress }: { onPress: () => void }) {
  const c = useColors();
  return <Pressable accessibilityRole="button" onPress={onPress} hitSlop={10}><Text style={{ color: c.tint, fontSize: 16, fontWeight: '600' }}>分享</Text></Pressable>;
}

/** The article title is already shown above; drop the Markdown H1. */
const stripTitle = (md: string) => md.replace(/^#\s+.*\n+/, '');

const markdownStyles = (c: Palette) => ({
  body: { color: c.text, fontSize: 16, lineHeight: 27 },
  heading2: { color: c.text, fontFamily: Serif, fontSize: 21, fontWeight: '700' as const, marginTop: 22, marginBottom: 8 },
  heading3: { color: c.text, fontSize: 18, fontWeight: '700' as const, marginTop: 16, marginBottom: 6 },
  strong: { fontWeight: '700' as const },
  link: { color: c.tint },
  bullet_list: { marginVertical: 6 },
  blockquote: { backgroundColor: c.soft, borderLeftColor: c.tint, borderLeftWidth: 4, paddingHorizontal: 12, paddingVertical: 6 },
  hr: { backgroundColor: c.border, marginVertical: 16 },
  thead: { backgroundColor: c.soft },
  th: { padding: 8, width: 116, fontWeight: '700' as const },
  tr: { borderBottomWidth: 1, borderColor: c.border, flexDirection: 'row' as const },
  td: { padding: 8, width: 116 },
  code_inline: { backgroundColor: c.chip, color: c.text },
});
