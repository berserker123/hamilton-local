import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Lang = 'zh' | 'en';
const KEY = 'hl.lang';
type Ctx = { lang: Lang; setLang: (lang: Lang) => void };
const LangContext = createContext<Ctx>({ lang: 'zh', setLang: () => undefined });

/** Chinese by default; the reader's choice is remembered on the device. */
export function LangProvider({ children }: PropsWithChildren) {
  const [lang, setState] = useState<Lang>('zh');
  useEffect(() => {
    AsyncStorage.getItem(KEY).then(v => { if (v === 'zh' || v === 'en') setState(v); }).catch(() => undefined);
  }, []);
  const setLang = (next: Lang) => { setState(next); void AsyncStorage.setItem(KEY, next).catch(() => undefined); };
  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

/** t('中文', 'English'): falls back to Chinese when the English text is missing. */
export function useLang() {
  const { lang, setLang } = useContext(LangContext);
  const t = (zh: string, en?: string | null) => (lang === 'en' && en ? en : zh);
  return { lang, setLang, t, en: lang === 'en' };
}
