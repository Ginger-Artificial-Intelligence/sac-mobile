import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useSyncStore } from '../../store/syncStore';
import { setAppBadge, startPush } from '../../lib/push';

// Registers for push while logged in, opens the chat a notification points to, and keeps the
// app-icon badge equal to the number of unread messages.
export default function PushManager() {
  const isAuthenticated = useSyncStore((s) => s.isAuthenticated);
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated) return;
    return startPush((chatId) => {
      const chat = useSyncStore.getState().chats.find((c) => c.id === chatId);
      router.push({
        pathname: `/chat/${chatId}`,
        params: {
          name: chat?.name ?? '',
          avatar: chat?.avatar ?? '',
          channel: chat?.channel ?? '',
          accountId: chat?.accountId ?? '',
          phoneNumber: chat?.phoneNumber ?? '',
        },
      } as any);
    });
  }, [isAuthenticated]);

  const unread = useSyncStore((s) => (s.isAuthenticated ? s.chats.reduce((n, c) => n + (c.unreadCount || 0), 0) : 0));
  useEffect(() => {
    setAppBadge(unread);
  }, [unread]);

  return null;
}
