import { Alert, Linking, Platform, Share } from 'react-native';
import * as WebBrowser from 'expo-web-browser';

export const SITE = 'https://hamiltonlocal.nz';

export async function openExternal(href: string) {
  try {
    const url = new URL(href, SITE);
    if (!['https:', 'http:'].includes(url.protocol)) return;
    await WebBrowser.openBrowserAsync(url.href);
  } catch {
    Alert.alert('链接暂时无法打开', '请稍后重试。');
  }
}

export function openMap(query: string) {
  const q = encodeURIComponent(query);
  const url = Platform.OS === 'ios' ? `https://maps.apple.com/?q=${q}` : `https://www.google.com/maps/search/?api=1&query=${q}`;
  void Linking.openURL(url).catch(() => Alert.alert('地图暂时无法打开', '请稍后重试。'));
}

export function share(title: string, path: string) {
  const url = new URL(path, SITE).href;
  void Share.share(Platform.OS === 'ios' ? { title, url } : { title, message: `${title}\n${url}` }).catch(() => undefined);
}
