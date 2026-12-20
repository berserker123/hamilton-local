import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import type { Lang } from '@/lib/i18n';

// Every Monday 9:00 (phone's local time) a local reminder points to 本周活动.
// Scheduled on the phone itself, so no server or push service is involved.
const ID = 'weekly-events';
const CHANNEL = 'weekly-events';
const MONDAY = 2; // expo-notifications weekdays: 1 = Sunday
const HOUR = 9;

const TEXT = {
  zh: { title: '本周活动出来了', body: '看看汉密尔顿这周有什么好玩的', channel: '每周活动提醒' },
  en: { title: "This week's events are out", body: "See what's on in Hamilton this week", channel: 'Weekly events reminder' },
};

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

async function schedule(lang: Lang) {
  const text = TEXT[lang];
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: text.channel, importance: AndroidImportance.DEFAULT });
  }
  let { status, canAskAgain } = await Notifications.getPermissionsAsync();
  if (status !== 'granted' && canAskAgain) ({ status } = await Notifications.requestPermissionsAsync());
  if (status !== 'granted') return;
  // Replace any earlier copy so the text follows the chosen language.
  await Notifications.cancelScheduledNotificationAsync(ID).catch(() => undefined);
  await Notifications.scheduleNotificationAsync({
    identifier: ID,
    content: { title: text.title, body: text.body, data: { url: '/events' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: MONDAY, hour: HOUR, minute: 0, channelId: CHANNEL },
  });
}

/** Keeps the Monday reminder scheduled, and opens the events tab when it is tapped. */
export function useWeeklyEventsReminder(lang: Lang) {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    schedule(lang).catch(() => undefined);
  }, [lang]);

  const response = Notifications.useLastNotificationResponse();
  const handled = useRef<string | null>(null);
  useEffect(() => {
    if (!response || Platform.OS === 'web') return;
    const key = `${response.notification.request.identifier}:${response.notification.date}`;
    if (handled.current === key) return;
    handled.current = key;
    if (response.notification.request.content.data?.url === '/events') router.push('/events');
  }, [response]);
}
