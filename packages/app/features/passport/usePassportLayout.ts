import { Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFeatureFlagStore } from '../../lib/featureFlags';
import { paneGeometry } from './layout';
import { useSplitWidth } from './splitContext';
import { useWindowLayout } from './windowLayout';

export function useSplitView() {
  return useFeatureFlagStore(
    ({ flags }) => Platform.OS !== 'web' && flags.passportSplit
  );
}

export function usePassportLayout() {
  const { width, fontScale } = useWindowDimensions();
  const { left, right } = useSafeAreaInsets();
  const split = useSplitView();
  const { fold } = useWindowLayout();
  const splitWidth = useSplitWidth();
  return {
    split,
    left,
    right,
    ...paneGeometry(
      split,
      splitWidth ?? width,
      fontScale,
      { left, right },
      fold
    ),
  };
}
