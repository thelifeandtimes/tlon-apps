import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Leave a tappable strip to dismiss a menu, including on a short cover
// in landscape. Share the available height with the animated iOS fallback.
export function useActionBounds() {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const margin = height - insets.top - insets.bottom < 540 ? 12 : 40;
  const top = insets.top + margin;
  const bottom = insets.bottom + margin;
  return {
    top,
    bottom,
    left: insets.left,
    right: insets.right,
    maxHeight: Math.max(0, height - top - bottom),
  };
}
