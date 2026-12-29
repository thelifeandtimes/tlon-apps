import { Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFeatureFlagStore } from '../../lib/featureFlags';
import { paneGeometry, selectedLayout } from './layout';
import { useSplitWidth } from './splitContext';
import { useWindowLayout } from './windowLayout';

export function usePassportMode() {
  return useFeatureFlagStore(({ flags }) =>
    Platform.OS === 'web' ? 'off' : selectedLayout(flags)
  );
}

export function usePassportLayout() {
  const { width, fontScale } = useWindowDimensions();
  const { left, right } = useSafeAreaInsets();
  const mode = usePassportMode();
  const { fold } = useWindowLayout();
  const splitWidth = useSplitWidth();
  return {
    mode,
    left,
    right,
    ...paneGeometry(
      mode,
      splitWidth ?? width,
      fontScale,
      { left, right },
      fold
    ),
  };
}
