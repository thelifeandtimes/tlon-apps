import { verticalDivision } from '@tloncorp/app/features/passport/layout';
import {
  AndroidTextDensity,
  WindowLayoutContext,
} from '@tloncorp/app/features/passport/windowLayout';
import { useVerticalBarEdgeIOS } from 'expo-status-bar';
import { type PropsWithChildren, useMemo } from 'react';
import { Platform, useWindowDimensions } from 'react-native';
import {
  ReservedRegionsProvider,
  useReservedRegions,
} from 'react-native-reserved-regions';

function WindowMetrics({ children }: PropsWithChildren) {
  const regions = useReservedRegions();
  const { width, scale } = useWindowDimensions();
  const verticalBar = useVerticalBarEdgeIOS() !== null;
  const value = useMemo(
    () => ({ fold: verticalDivision(regions, width), verticalBar }),
    [regions, width, verticalBar]
  );

  return (
    <WindowLayoutContext.Provider value={value}>
      <AndroidTextDensity.Provider
        value={Platform.OS === 'android' ? scale : undefined}
      >
        {children}
      </AndroidTextDensity.Provider>
    </WindowLayoutContext.Provider>
  );
}

// Use one full-window coordinate space, even when switching ships or
// changing experiments. Moving this provider would remount the navigator.
export function FoldableWindow({ children }: PropsWithChildren) {
  return (
    <ReservedRegionsProvider style={{ flex: 1 }}>
      <WindowMetrics>{children}</WindowMetrics>
    </ReservedRegionsProvider>
  );
}
