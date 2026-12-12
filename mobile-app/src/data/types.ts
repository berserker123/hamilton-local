export interface EventItem {
    id: string;
    title_zh: string;
    title_en?: string;
    dates?: string[];
    time?: string;
    venue?: string;
    town?: string;
    price_zh?: string;
    price_en?: string;
    source_url?: string;
    family_friendly?: boolean;
    notes_zh?: string;
    notes_en?: string;
    description_zh?: string;
    description_en?: string;
}
export interface EventsData {
    week_label_zh: string;
    window: {
        start: string;
        end: string;
        timezone: string;
    };
    picks: EventItem[];
    markets: EventItem[];
    festivals: EventItem[];
}
export interface SourceText {
    text: string;
    url: string;
}
export interface FoodPlace {
    id: string;
    name: string;
    nameZh: string | null;
    cuisineZh: string | null;
    cuisineEn: string | null;
    /** Cuisine row ids, e.g. ["southeast-asian"]; missing in data exported before 1.0.1. */
    cuisines?: string[];
    /** File name under https://hamiltonlocal.nz/photos/; missing when the website has no photo. */
    photo?: string;
    /** CSS object-position from the website, e.g. "72% 50%". */
    photoPosition?: string;
    suburb: string | null;
    address: string;
    website: string;
    hours: SourceText[];
    price: SourceText | null;
    occasions: {
        id: string;
        whyZh: string;
        whyEn: string;
    }[];
    facts: {
        zh: string;
        en: string;
        url: string;
    }[];
}
export interface FoodData {
    checked: string;
    places: FoodPlace[];
    perks: {
        name: string;
        where: string;
        perkZh: string;
        perkEn: string;
        conditionsZh: string;
        conditionsEn: string;
        url: string;
    }[];
}
export interface Article {
    id: string;
    board: string;
    titleZh: string;
    titleEn: string;
    published: string;
    checked: string;
    validUntil?: string;
    format?: string;
    cover?: string;
    kickerZh?: string;
    kickerEn?: string;
    coverAltZh?: string;
    coverAltEn?: string;
    answerZh: string;
    answerEn?: string;
    whoZh?: string;
    whoEn?: string;
    factsZh?: string[];
    factsEn?: string[];
    actionsZh?: string[];
    actionsEn?: string[];
    noteZh?: string;
    noteEn?: string;
    markdown?: string;
    /** App-only English translation of a long read (mobile-app/content/talk-long-en/). */
    markdownEn?: string;
    sources: {
        label: string;
        url: string;
    }[];
    statsZh?: string[][];
    statsEn?: string[][];
    factsTitleZh?: string;
    factsTitleEn?: string;
    actionsTitleZh?: string;
    actionsTitleEn?: string;
    cta?: {
        href: string;
        zh: string;
        en: string;
    };
    prompts?: {
        titleZh: string;
        titleEn?: string;
        text: string;
    }[];
}
export interface NewsItem {
    id: string;
    date: string;
    until?: string;
    titleZh: string;
    titleEn: string;
    bodyZh: string;
    bodyEn?: string;
    takeZh?: string;
    takeEn?: string;
    source: string;
    url: string;
}
export interface TalkData {
    boards: {
        id: string;
        zh: string;
        en: string;
        taglineZh: string;
        taglineEn: string;
    }[];
    alerts: {
        id: string;
        zh: string;
        en: string;
        until?: string;
        href: string;
    }[];
    articles: Article[];
    news: NewsItem[];
}
export interface MetaData {
    schema_version: number;
    exported_at: string;
    week_label_zh: string;
    window: EventsData['window'];
}
/** 日常好去处 (Everyday outings), from source/src/places.json. */
export interface Outing {
    id: string;
    name: string;
    zh: string;
    area: string;
    address: string;
    indoor: boolean;
    free?: boolean | null;
    hours?: string;
    price?: string;
    tag: string;
    description: string;
    url: string;
    source?: string;
    km?: number | null;
    photo?: string;
    photoAlt?: string;
    photoPosition?: string;
    photoCredit?: string;
    photoLicense?: string;
    kinds?: string[];
    en?: { tag?: string; description?: string; hours?: string; price?: string; photoAlt?: string; area?: string };
}
export interface PlacesData {
    places: Outing[];
}
export interface DataMap {
    events: EventsData;
    food: FoodData;
    talk: TalkData;
    places: PlacesData;
    meta: MetaData;
}
