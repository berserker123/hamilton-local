import { useLocalSearchParams } from 'expo-router';
import { Page, Copy, External } from '@/components/content';
import { useData } from '@/data';
export default function FoodDetail() {
    const { id } = useLocalSearchParams<{
        id: string;
    }>();
    const data = useData('food');
    const item = data.places.find(item => item.id === id);
    if (!item)
        return <Page title="未找到商家"><Copy>请返回列表。</Copy></Page>;
    return <Page title={item.nameZh || item.name}><Copy>{item.cuisineZh} · {item.suburb}</Copy><Copy>{item.address}</Copy><Copy>核对日期：{data.checked}</Copy><External href={item.website} label="官方网站"/>{item.hours?.map((hour, i) => <External key={i} href={hour.url} label={hour.text}/>)}{item.price && <External href={item.price.url} label={item.price.text}/>}{item.occasions?.map((entry, i) => <Copy key={i}>{entry.whyZh}</Copy>)}{item.facts?.map((fact, i) => <External key={i} href={fact.url} label={fact.zh}/>)}</Page>;
}
