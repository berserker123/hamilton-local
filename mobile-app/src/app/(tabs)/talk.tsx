import { Page, Copy, Row, External } from '@/components/content';
import { isCurrent, useData } from '@/data';
export default function Talk() {
    const data = useData('talk');
    return <Page title="屯里二三事">{data.alerts.filter(item => isCurrent(item.until)).map(item => <External key={item.id} href={item.href} label={item.zh}/>)}{data.articles.filter(item => isCurrent(item.validUntil)).sort((a, b) => b.published.localeCompare(a.published)).map(item => <Row key={item.id} title={item.titleZh} subtitle={[data.boards.find(board => board.id === item.board)?.zh, item.published].filter(Boolean).join(' · ')} href={{ pathname: '/talk/[id]', params: { id: item.id } }}/>)}<Copy>短讯</Copy>{data.news.filter(item => isCurrent(item.until)).sort((a, b) => b.date.localeCompare(a.date)).map(item => <Row key={item.id} title={item.titleZh} subtitle={item.date} href={{ pathname: '/talk/[id]', params: { id: item.id } }}/>)}</Page>;
}
