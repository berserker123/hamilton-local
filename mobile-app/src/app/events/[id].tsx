import { useLocalSearchParams } from 'expo-router';
import { Page, Copy, External } from '@/components/content';
import { useData } from '@/data';
export default function EventDetail() {
    const { id } = useLocalSearchParams<{
        id: string;
    }>();
    const data = useData('events');
    const item = [...data.picks, ...data.markets].find(item => item.id === id);
    if (!item)
        return <Page title="未找到活动"><Copy>请返回列表。</Copy></Page>;
    return <Page title={item.title_zh || item.title_en || ''}><Copy>{item.dates?.join('、')}</Copy><Copy>{item.time}</Copy><Copy>{[item.town, item.venue].filter(Boolean).join(' · ')}</Copy><Copy>{item.price_zh || item.price_en}</Copy>{item.family_friendly && <Copy>适合家庭</Copy>}<Copy>{item.notes_zh || item.description_zh}</Copy><External href={item.source_url}/></Page>;
}
