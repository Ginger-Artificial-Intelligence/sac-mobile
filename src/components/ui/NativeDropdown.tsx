import React, { useState, useRef } from 'react';
import {
  Modal,
  Pressable,
  View,
  ScrollView,
  StyleSheet,
  Dimensions,
  TouchableOpacity
} from 'react-native';
import { Text } from './Text';
import { Icon } from './Icon';
import { MaterialCommunityIcons } from '@expo/vector-icons';

/** Brand mark of a channel (the same glyphs the chat rows use) */
export function channelBrand(channel?: string | null): { icon: 'whatsapp' | 'facebook-messenger' | 'instagram'; color: string } | null {
  switch (String(channel || '').toLowerCase()) {
    case 'whatsapp': return { icon: 'whatsapp', color: '#25D366' };
    case 'messenger':
    case 'facebook': return { icon: 'facebook-messenger', color: '#0084FF' };
    case 'instagram': return { icon: 'instagram', color: '#E1306C' };
    default: return null;
  }
}
import { useThemeStore } from '../../store/themeStore';
import { HapticPressable } from './HapticPressable';
import { hapticFeedback } from '@/lib/utils';

export interface DropdownAction {
  label: string;
  onClick: () => void;
  icon?: string;
  channel?: string;
  phoneNumber?: string;
}

export interface NativeDropdownProps {
  expanded: boolean;
  onDismissRequest: () => void;
  onRequestOpen: () => void;
  trigger: React.ReactNode;
  actions: DropdownAction[];
  style?: any;
}

export function NativeDropdown({
  expanded,
  onDismissRequest,
  onRequestOpen,
  trigger,
  actions,
  style,
}: NativeDropdownProps) {
  const triggerRef = useRef<View>(null);
  const [dropdownPosition, setDropdownPosition] = useState({ x: 0, y: 0, width: 0 });
  const isDark = useThemeStore((state) => state.isDark);
  const colors = useThemeStore((state) => state.colors);

  // Measure first, then open, so the menu appears at its final position instead of at a default
  // spot and then jumping. The timer is a safety net in case the measure callback never fires.
  const handleOpen = () => {
    const node = triggerRef.current;
    if (!node) {
      onRequestOpen();
      return;
    }
    let opened = false;
    const open = () => {
      if (opened) return;
      opened = true;
      onRequestOpen();
    };
    const fallback = setTimeout(open, 80);
    node.measureInWindow((x, y, width, height) => {
      clearTimeout(fallback);
      if (typeof x === 'number' && typeof y === 'number') {
        setDropdownPosition({
          x: x,
          y: y + (height || 0) + 4,
          width: width || 140,
        });
      }
      open();
    });
  };

  const screenWidth = Dimensions.get('window').width;
  const screenHeight = Dimensions.get('window').height;
  const dropdownWidth = Math.min(Math.max(dropdownPosition.width || 0, 220), screenWidth - 32);

  const isRightSide = dropdownPosition.x > screenWidth / 2;
  const computedLeft = isRightSide
    ? Math.max(16, (dropdownPosition.x + (dropdownPosition.width || 0)) - dropdownWidth)
    : Math.min(Math.max(dropdownPosition.x || 16, 16), screenWidth - dropdownWidth - 16);

  const leftPos = dropdownPosition.x > 0 ? computedLeft : screenWidth - dropdownWidth - 16;
  const topPos = dropdownPosition.y > 0 ? Math.min(dropdownPosition.y, screenHeight - 300) : 64;

  return (
    <View ref={triggerRef} style={style} collapsable={false}>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={handleOpen}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        style={{ width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' }}
      >
        {trigger}
      </TouchableOpacity>

      <Modal
        visible={expanded}
        transparent
        statusBarTranslucent
        animationType="none"
        onRequestClose={onDismissRequest}
      >
        <Pressable style={styles.overlay} onPress={onDismissRequest}>
          <View
            style={[
              styles.menuContainer,
              {
                top: topPos,
                left: leftPos,
                width: dropdownWidth,
                backgroundColor: colors.surfaceContainerLowest,
                borderColor: colors.divider,
                shadowColor: isDark ? '#000000' : '#00326b',
              }
            ]}
          >
            <ScrollView
              style={styles.scrollView}
              keyboardShouldPersistTaps="handled"
            >
              {actions.map((action, index) => {
                let iconName: any = null;
                const iconColor = isDark ? '#8d919d' : '#5f6368';
                const brand = channelBrand(action.channel);
                if (!brand && action.icon) iconName = action.icon;

                return (
                  <TouchableOpacity
                    key={index}
                    onPress={() => {
                      onDismissRequest();
                      action.onClick();
                      hapticFeedback("light");
                    }}
                    style={[styles.item, { borderBottomColor: colors.divider }]}
                  >
                    <View style={styles.itemRow}>
                      {brand ? (
                        <MaterialCommunityIcons name={brand.icon} size={18} color={brand.color} style={{ marginRight: 8 }} />
                      ) : iconName && (
                        <Icon name={iconName} size={16} color={iconColor} style={{ marginRight: 8 }} />
                      )}
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.itemText, { color: colors.onSurface }]} numberOfLines={1}>
                          {action.label}
                        </Text>
                        {action.phoneNumber ? (
                          <Text style={[styles.itemSubtext, { color: colors.outline }]} numberOfLines={1}>
                            {action.phoneNumber}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  menuContainer: {
    position: 'absolute',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 50, 107, 0.1)',
    shadowColor: '#00326b',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
    overflow: 'hidden',
  },
  scrollView: {
    maxHeight: 240,
  },
  item: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 50, 107, 0.05)',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#0b1c30',
  },
  itemSubtext: {
    fontSize: 12,
    color: '#737782',
    marginTop: 2,
  },
});
