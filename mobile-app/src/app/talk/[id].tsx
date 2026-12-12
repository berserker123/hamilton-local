import { Pressable, ScrollView, Text, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import Markdown from 'react-native-markdown-display';
import { Bullets, Button, Buttons, Callout, Card, Copy, Cover, DetailScreen, Meta, Section, Title } from '@/components/content';
import { Serif, useColors, type Palette } from '@/constants/theme';
import { isCurrent, useData } from '@/data';
import { monthDay } from '@/lib/dates';
import { openExternal, share } from '@/lib/links';
import { readingMinutes } from '@/lib/talk';
import { useLang } from '@/lib/i18n';

export default function TalkDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useData('talk');
  const c = useColors();
  const { t, lang, en } = useLang();
  const article = data.articles.find(a => a.id === id);
  const news = data.news.find(n => n.id === id);

  if (article) {
    const boardItem = data.boards.find(b => b.id === article.board);
    const board = boardItem ? t(boardItem.zh, boardItem.en) : undefined;
    const title = t(article.titleZh, article.titleEn);
    const body = en && article.markdownEn ? article.markdownEn : article.markdown;
    const zhOnlyBody = en && !!article.markdown && !article.markdownEn;
    const stats = en && article.statsEn?.length ? article.statsEn : article.statsZh;
    const facts = en && article.factsEn?.length ? article.factsEn : article.factsZh;
    const actions = en && article.actionsEn?.length ? article.actionsEn : article.actionsZh;
    const path = `/talk/${article.id}/`;
    return (
      <DetailScreen>
        <Stack.Screen options={{ title: board ?? t('屯里二三事', 'Tron Talk'), headerRight: () => <ShareButton onPress={() => share(title, path)} /> }} />
        <Cover uri={article.cover} label={t(article.coverAltZh || article.titleZh, article.coverAltEn || article.titleEn)} />
        <Title kicker={t(article.kickerZh || board || '', article.kickerEn || board) || undefined}>{title}</Title>
        <Meta>{t(`${monthDay(article.published)}发布 · ${monthDay(article.checked)}核对 · ${readingMinutes(article)}分钟阅读`, `Published ${monthDay(article.published, 'en')} · checked ${monthDay(article.checked, 'en')} · ${readingMinutes(article, true)} min read`)}</Meta>
        {!isCurrent(article.validUntil) && <Callout title={t('注意', 'Note')}><Copy>{t('这篇内容已过有效期，请以官方信息为准。', 'This article is past its review date. Check official sources.')}</Copy></Callout>}
        <Callout title={t('先说结论', 'The short answer')}><Copy>{t(article.answerZh, article.answerEn)}</Copy></Callout>
        {!!article.whoZh && <Meta>{t('适合谁看：', 'Who it’s for: ')}{t(article.whoZh, article.whoEn)}</Meta>}
        {!!stats?.length && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {stats.map(([label, value, note], i) => (
              <Card key={i} style={{ flexBasis: '46%', flexGrow: 1 }}>
                <Meta>{label}</Meta>
                <Text style={{ color: c.tint, fontSize: 24, fontWeight: '800' }}>{value}</Text>
                {!!note && <Meta>{note}</Meta>}
              </Card>
            ))}
          </View>
        )}
        {zhOnlyBody && <Callout tone="kowhai" title="Chinese only"><Copy>The full article below is in Chinese.</Copy></Callout>}
        {body ? (
          <Markdown style={markdownStyles(c)} rules={{ table: (node, children) => <ScrollView key={node.key} horizontal style={{ marginVertical: 10 }}><View style={{ borderWidth: 1, borderColor: c.border, borderRadius: 8}}>{children}</View></ScrollView> }}
            onLinkPress={url => { void openExternal(url); return false; }}>
            {stripTitle(body)}
          </Markdown>
        ) : (
          <>
            {!!facts?.length && <Section title={t(article.factsTitleZh || '要点', article.factsTitleEn || 'Key facts')}><Bullets items={facts} /></Section>}
            {!!actions?.length && <Section title={t(article.actionsTitleZh || '怎么做', article.actionsTitleEn || 'What to do')}><Bullets items={actions} /></Section>}
          </>
        )}
        {!!article.noteZh && <Callout tone="kowhai" title={t('提示', 'Tip')}><Copy>{t(article.noteZh, article.noteEn)}</Copy></Callout>}
        {article.prompts?.map((p, i) => (
          <Section key={i} title={t(p.titleZh, p.titleEn)} note={t('长按文字可以复制', 'Long-press to copy')}>
            <Card><Text selectable style={{ color: c.text, fontSize: 14, lineHeight: 21, fontFamily: 'monospace' }}>{p.text}</Text></Card>
          </Section>
        ))}
        <Buttons>
          {!!article.cta && <Button label={t(article.cta.zh, article.cta.en)} onPress={() => void openExternal(article.cta!.href)} />}
          <Button kind="secondary" label={t('分享给朋友', 'Share')} onPress={() => share(title, path)} />
        </Buttons>
        {!!article.sources?.length && (
          <Section title={t('资料来源', 'Sources')}>
            {article.sources.map(s => <Text key={s.url} accessibilityRole="link" onPress={() => void openExternal(s.url)} style={{ color: c.tint, fontSize: 14, lineHeight: 21 }}>{s.label} ↗</Text>)}
          </Section>
        )}
      </DetailScreen>
    );
  }

  if (news && isCurrent(news.until)) {
    return (
      <DetailScreen>
        <Stack.Screen options={{ title: t('短讯', 'News') }} />
        <Meta>{monthDay(news.date, lang)} · {news.source}</Meta>
        <Title>{t(news.titleZh, news.titleEn)}</Title>
        <Copy>{t(news.bodyZh, news.bodyEn)}</Copy>
        {!!news.takeZh && <Callout title={t('跟你有关的', 'Why it matters')}><Copy>{t(news.takeZh, news.takeEn)}</Copy></Callout>}
        <Buttons><Button kind="secondary" label={t(`看原文（${news.source}）`, `Original (${news.source})`)} onPress={() => void openExternal(news.url)} /></Buttons>
      </DetailScreen>
    );
  }

  return <DetailScreen><Title>{t('没找到这篇', 'Not found')}</Title><Copy muted>{t('内容可能已经过期，请返回列表。', 'It may have expired. Please go back to the list.')}</Copy></DetailScreen>;
}

function ShareButton({ onPress }: { onPress: () => void }) {
  const c = useColors();
  const { t } = useLang();
  return <Pressable accessibilityRole="button" onPress={onPress} hitSlop={10}><Text style={{ color: c.tint, fontSize: 16, fontWeight: '600' }}>{t('分享', 'Share')}</Text></Pressable>;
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
