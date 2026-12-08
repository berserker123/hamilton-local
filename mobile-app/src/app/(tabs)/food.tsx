import { Page, Copy, Row, External } from '@/components/content';
import { useData } from '@/data';
export default function Food() {
    const data = useData('food');
    return <Page title="屯里食堂"><Copy>核对日期：{data.checked}</Copy>{data.places.map(item => <Row key={item.id} title={item.nameZh || item.name} subtitle={[item.cuisineZh, item.suburb].filter(Boolean).join(' · ')} href={{ pathname: '/food/[id]', params: { id: item.id } }}/>)}<Copy>优惠</Copy>{data.perks.map((item, i) => <External key={i} href={item.url} label={`${item.name} · ${item.perkZh} ${item.conditionsZh}`}/>)}</Page>;
}
