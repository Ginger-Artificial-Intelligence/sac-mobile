// Push notifications through Firebase Cloud Messaging (setup steps in PUSH_NOTIFICATIONS.md).
// Everything here is best-effort: without Firebase's config files in the build, or without the
// notification permission, the app works as before, just without system notifications.

import { AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import API from '../config/axios';
import { GATEWAY_URL } from '../constants/api';
import { storage } from '../store/mmkv';

const TOKEN_KEY = 'push_fcm_token';
const REGISTER_URL = `${GATEWAY_URL}/api/v1/push/register`;
const CHANNEL_ID = 'messages';

// React Native Firebase v22+ only has the function-style API: fn(messaging, ...)
type Fb = { m: any; messaging: any };

function getFirebase(): Fb | null {
  try {
    // Loaded lazily so a build without Firebase's config files does not fail at startup
    const m = require('@react-native-firebase/messaging');
    return { m, messaging: m.getMessaging() };
  } catch (e: any) {
    console.warn('[push] Firebase not available:', e?.message || e);
    return null;
  }
}

// While the app is open the in-app banner shows new messages; the system notification is for when it is not.
// A reminder is the exception: it must make a sound even while the app is open (its alert shows on screen).
Notifications.setNotificationHandler({
  handleNotification: async (n) => {
    const reminder = n.request.content.data?.kind === 'reminder';
    return {
      shouldShowBanner: false,
      shouldShowList: false,
      shouldPlaySound: reminder,
      shouldSetBadge: true,
    };
  },
});

const REMINDER_CHANNEL_ID = 'reminders';

/** Sound + system notification for a reminder that just fired (works open or in the background). */
export async function notifyReminder(content: string, chatId: string) {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
        name: 'Reminders',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
        vibrationPattern: [0, 400, 250, 400],
      });
    }
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Reminder', body: content, sound: 'default', data: { kind: 'reminder', chatId } },
      trigger: Platform.OS === 'android' ? { channelId: REMINDER_CHANNEL_ID } : null,
    });
  } catch (e) {
    console.warn('[push] reminder notification failed:', e);
  }
}

async function askPermission({ m, messaging }: Fb): Promise<boolean> {
  if (Platform.OS === 'android') {
    // Android 13+ shows a permission prompt; older versions grant it automatically
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Messages',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#00326b',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
    });
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    return (await Notifications.requestPermissionsAsync()).granted;
  }
  const status = await m.requestPermission(messaging);
  return status === 1 || status === 2; // AUTHORIZED or PROVISIONAL
}

async function registerToken(token: string) {
  await API.post(REGISTER_URL, { token, platform: Platform.OS });
  storage.set(TOKEN_KEY, token);
}

/** Registers this phone for push and wires tap handling. Returns a cleanup function. */
export function startPush(openChat: (chatId: string) => void): () => void {
  const fb = getFirebase();
  if (!fb) return () => {};
  const { m, messaging } = fb;
  let stopped = false;
  const cleanups: Array<() => void> = [];

  (async () => {
    try {
      if (!(await askPermission(fb)) || stopped) return;
      const token = await m.getToken(messaging);
      if (token && !stopped) {
        await registerToken(token);
        console.log('[push] registered this phone for notifications');
      }
      cleanups.push(
        m.onTokenRefresh(messaging, (t: string) => {
          registerToken(t).catch((e) => console.warn('[push] token refresh failed:', e?.message));
        })
      );
      // A tap while the app is in the background, or on the notification that started it
      const tapped = (m: any) => m?.data?.chatId && openChat(String(m.data.chatId));
      cleanups.push(m.onNotificationOpenedApp(messaging, tapped));
      tapped(await m.getInitialNotification(messaging));
    } catch (e: any) {
      // Typically "no Firebase app": the build has no google-services.json / GoogleService-Info.plist
      console.warn('[push] not started:', e?.message || e);
    }
  })();

  return () => {
    stopped = true;
    cleanups.forEach((c) => c());
  };
}

/** Tells the server to stop sending to this phone (called when logging out). */
export async function stopPush() {
  const token = storage.getString(TOKEN_KEY);
  if (!token) return;
  storage.remove(TOKEN_KEY);
  try {
    await API.delete(REGISTER_URL, { data: { token } });
  } catch (e: any) {
    console.warn('[push] unregister failed:', e?.message);
  }
  try {
    const fb = getFirebase();
    await fb?.m.deleteToken(fb.messaging);
  } catch {}
}

/** Removes a chat's notification from the notification bar (it was just opened). */
export async function clearChatNotifications(chatId: string) {
  try {
    const shown = await Notifications.getPresentedNotificationsAsync();
    await Promise.all(
      shown
        .filter((n) => {
          const data: any = n.request.content.data;
          return String(data?.chatId ?? '') === chatId;
        })
        .map((n) => Notifications.dismissNotificationAsync(n.request.identifier))
    );
  } catch {}
}

export const setAppBadge = (count: number) =>
  Notifications.setBadgeCountAsync(Math.max(0, count)).catch(() => {});

export const isAppActive = () => AppState.currentState === 'active';
