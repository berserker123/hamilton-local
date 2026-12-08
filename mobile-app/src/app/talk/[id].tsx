import { useLocalSearchParams } from 'expo-router';
import Markdown from 'react-native-markdown-display';
import { Page, Copy, Cover, External, openExternal } from '@/components/content';
import { isCurrent, useData } from '@/data';
import { useColors } from '@/constants/theme';
export default function TalkDetail() {
    const { id } = useLocalSearchParams<{
        id: string;
    }>();
    const data = useData('talk');
    const c = useColors();
    const article = data.articles.find(item => item.id === id);
    const news = data.news.find(item => item.id === id);
    if (article)
        return <Page title={article.titleZh}><Cover uri={article.cover} label={article.coverAltZh || article.titleZh}/><Copy>{article.published} · 核对：{article.checked}</Copy>{!isCurrent(article.validUntil) && <Copy>内容已过有效期，请以官方信息为准。</Copy>}<Copy>{article.answerZh}</Copy>{article.whoZh && <Copy>{article.whoZh}</Copy>}{article.markdown ? <Markdown style={{ body: { color: c.text, fontSize: 16, lineHeight: 26 }, table: { borderColor: c.border }, link: { color: c.tint } }} onLinkPress={url => { void openExternal(url); return false; }}>{article.markdown}</Markdown> : <>{article.factsZh?.map((text, i) => <Copy key={`f${i}`}>{text}</Copy>)}{article.actionsZh?.map((text, i) => <Copy key={`a${i}`}>{text}</Copy>)}</>}{article.noteZh && <Copy>{article.noteZh}</Copy>}{article.prompts?.map((prompt, i) => <Copy key={i}>{prompt.titleZh}{'\n'}{prompt.text}</Copy>)}{article.cta && <External href={article.cta.href} label={article.cta.zh}/>}{article.sources?.map(source => <External key={source.url} href={source.url} label={source.label}/>)}</Page>;
    if (news && isCurrent(news.until))
        return <Page title={news.titleZh}><Copy>{news.date}</Copy><Copy>{news.bodyZh}</Copy><Copy>{news.takeZh}</Copy><External href={news.url} label={news.source}/></Page>;
    return <Page title="未找到内容"><Copy>内容可能已过期，请返回列表。</Copy></Page>;
}
