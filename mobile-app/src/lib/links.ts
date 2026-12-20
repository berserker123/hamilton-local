import { ActionSheetIOS, Alert, Linking, Platform, Share } from 'react-native';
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

// Frank 2026-12-21: on iPhone let people choose Apple Maps or Google Maps.
// The Google link opens the Google Maps app when it is installed, otherwise Google Maps in the browser.
export function openMap(query: string, en = false) {
  const q = encodeURIComponent(query);
  const google = `https://www.google.com/maps/search/?api=1&query=${q}`;
  const open = (url: string) => void Linking.openURL(url).catch(() => Alert.alert(en ? "Couldn't open the map" : '地图暂时无法打开', en ? 'Please try again later.' : '请稍后重试。'));
  if (Platform.OS !== 'ios') return open(google);
  ActionSheetIOS.showActionSheetWithOptions(
    { options: [en ? 'Apple Maps' : 'Apple 地图', en ? 'Google Maps' : 'Google 地图', en ? 'Cancel' : '取消'], cancelButtonIndex: 2, title: en ? 'Open in' : '用哪个地图打开' },
    i => { if (i === 0) open(`https://maps.apple.com/?q=${q}`); else if (i === 1) open(google); },
  );
}

export function share(title: string, path: string) {
  const url = new URL(path, SITE).href;
  void Share.share(Platform.OS === 'ios' ? { title, url } : { title, message: `${title}\n${url}` }).catch(() => undefined);
}
