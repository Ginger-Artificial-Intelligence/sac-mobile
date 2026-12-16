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

function getMessaging(): any | null {
  try {
    // Loaded lazily so a build without Firebase's config files does not fail at startup
    return require('@react-native-firebase/messaging').default();
  } catch {
    return null;
  }
}

// While the app is open the in-app banner shows new messages; the system notification is for when it is not.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: true,
  }),
});

async function askPermission(messaging: any): Promise<boolean> {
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
  const status = await messaging.requestPermission();
  return status === 1 || status === 2; // AUTHORIZED or PROVISIONAL
}

async function registerToken(token: string) {
  await API.post(REGISTER_URL, { token, platform: Platform.OS });
  storage.set(TOKEN_KEY, token);
}

/** Registers this phone for push and wires tap handling. Returns a cleanup function. */
export function startPush(openChat: (chatId: string) => void): () => void {
  const messaging = getMessaging();
  if (!messaging) return () => {};
  let stopped = false;
  const cleanups: Array<() => void> = [];

  (async () => {
    try {
      if (!(await askPermission(messaging)) || stopped) return;
      const token = await messaging.getToken();
      if (token && !stopped) await registerToken(token);
      cleanups.push(
        messaging.onTokenRefresh((t: string) => {
          registerToken(t).catch((e) => console.warn('[push] token refresh failed:', e?.message));
        })
      );
      // A tap while the app is in the background, or on the notification that started it
      const tapped = (m: any) => m?.data?.chatId && openChat(String(m.data.chatId));
      cleanups.push(messaging.onNotificationOpenedApp(tapped));
      tapped(await messaging.getInitialNotification());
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
    await getMessaging()?.deleteToken();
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
