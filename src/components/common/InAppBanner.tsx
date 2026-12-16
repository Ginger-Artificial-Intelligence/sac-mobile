import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../ui/Text';
import { Icon } from '../ui/Icon';
import { useBannerStore } from '../../store/bannerStore';
import { useThemeStore } from '../../store/themeStore';
import { useSyncStore } from '../../store/syncStore';

const SHOW_MS = 4500;

// The "new message" bubble that slides in from the top while the app is open (like WhatsApp).
// Tap it to open the chat.
export default function InAppBanner() {
  const banner = useBannerStore((s) => s.banner);
  const hide = useBannerStore((s) => s.hide);
  const colors = useThemeStore((s) => s.colors);
  const insets = useSafeAreaInsets();
  const router = useRouter();

  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(hide, SHOW_MS);
    return () => clearTimeout(t);
  }, [banner?.id]);

  if (!banner) return null;

  const open = () => {
    const chat = useSyncStore.getState().chats.find((c) => c.id === banner.chatId);
    hide();
    router.push({
      pathname: `/chat/${banner.chatId}`,
      params: {
        name: chat?.name ?? banner.title,
        avatar: chat?.avatar ?? '',
        channel: chat?.channel ?? '',
        accountId: chat?.accountId ?? '',
        phoneNumber: chat?.phoneNumber ?? '',
      },
    } as any);
  };

  return (
    <Animated.View
      key={banner.id}
      entering={FadeInUp.duration(220)}
      exiting={FadeOutUp.duration(160)}
      pointerEvents="box-none"
      style={{ position: 'absolute', top: insets.top + 8, left: 12, right: 12, zIndex: 1000 }}
    >
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`New message from ${banner.title}: ${banner.body}`}
        className="active:opacity-80"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 14,
          paddingVertical: 12,
          borderRadius: 16,
          backgroundColor: colors.surfaceContainerHigh,
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          elevation: 6,
          shadowColor: '#000',
          shadowOpacity: 0.18,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
        }}
      >
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.chatAccent, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="chat" size={20} color={colors.onChatAccent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '700', color: colors.onSurface }}>{banner.title}</Text>
          <Text numberOfLines={1} style={{ fontSize: 13, color: colors.onSurfaceVariant }}>{banner.body}</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}
