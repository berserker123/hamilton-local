import { Page, Copy, Row } from '@/components/content';
import { useData } from '@/data';
export default function Events() {
    const data = useData('events');
    return <Page title="本周活动"><Copy>{data.week_label_zh}</Copy>{data.picks.map(item => <Row key={item.id} title={item.title_zh || item.title_en || ''} subtitle={[item.dates?.join('、'), item.town, item.venue].filter(Boolean).join(' · ')} href={{ pathname: '/events/[id]', params: { id: item.id } }}/>)}<Copy>市集</Copy>{data.markets.map(item => <Row key={item.id} title={item.title_zh || item.title_en || ''} subtitle={[item.dates?.join('、'), item.town].filter(Boolean).join(' · ')} href={{ pathname: '/events/[id]', params: { id: item.id } }}/>)}</Page>;
}
