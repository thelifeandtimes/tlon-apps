import { Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFeatureFlagStore } from '../../lib/featureFlags';
import { paneWidth, selectedLayout } from './layout';

export function usePassportLayout() {
  const { width, fontScale } = useWindowDimensions();
  const { left, right } = useSafeAreaInsets();
  const mode = useFeatureFlagStore(({ flags }) =>
    Platform.OS === 'web' ? 'off' : selectedLayout(flags)
  );
  const available = Math.max(0, width - left - right);
  return {
    mode,
    width: available,
    left,
    right,
    pane: paneWidth(mode, available, fontScale),
  };
}
