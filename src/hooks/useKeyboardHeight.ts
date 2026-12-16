import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Current on-screen keyboard height. Modals on Android do not resize when the keyboard opens
 * (and KeyboardAvoidingView is a no-op there), so a modal pads its bottom by this value instead.
 */
export function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', (e) =>
      setHeight(e.endCoordinates.height)
    );
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return height;
}

/**
 * Space to keep clear at the bottom of a window that is drawn edge to edge (under the navigation bar):
 * the keyboard plus the navigation bar it covers, or just the navigation bar when the keyboard is closed.
 * React Native reports the keyboard height WITHOUT the navigation bar, so the bar has to be added back,
 * otherwise phones with a tall bar (3-button navigation) hide the bottom of the screen behind the keyboard.
 */
export function useBottomInset(): number {
  const keyboard = useKeyboardHeight();
  const { bottom } = useSafeAreaInsets();
  return keyboard > 0 ? keyboard + bottom : bottom;
}
