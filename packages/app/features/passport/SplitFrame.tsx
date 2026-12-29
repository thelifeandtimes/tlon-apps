import {
  NavigationProvider,
  type NavigationState,
  type PartialState,
} from '@react-navigation/native';
import { type ComponentProps, type ReactNode, useMemo, useState } from 'react';
import {
  SafeAreaFrameContext,
  SafeAreaInsetsContext,
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { View, XStack } from 'tamagui';

import type { RootStackParamList } from '../../navigation/types';
import { SplitInbox } from './SplitInbox';
import { SplitEditorContext, SplitWidthContext } from './splitContext';
import { usePassportLayout } from './usePassportLayout';

const destinations = new Set<keyof RootStackParamList>([
  'MainTabs',
  'Channel',
  'DM',
  'GroupDM',
  'Post',
  'GroupChannels',
]);

type Props = ComponentProps<typeof NavigationProvider> & {
  route: NavigationState['routes'][number] & {
    state?: NavigationState | PartialState<NavigationState>;
  };
  children: ReactNode;
};

/** Give the entire native stack the right page. Keep the stack in the
 * same child slot even with the inbox closed or on the cover. */
export function SplitFrame({ route, navigation, children }: Props) {
  const { mode, pane, gap, width, left, right } = usePassportLayout();
  const frame = useSafeAreaFrame();
  const insets = useSafeAreaInsets();
  const [collapsed, setCollapsed] = useState(false);
  const [editing, setEditing] = useState(false);
  const enabled = mode === 'passportSplit' && pane > 0;
  const visible =
    enabled &&
    !editing &&
    destinations.has(route.name as keyof RootStackParamList);
  // Keep controls clear of a physical divider even when closing the inbox
  // would otherwise give the conversation more room.
  const rail = collapsed && !gap;
  const inboxWidth = rail ? 56 : pane;
  const mainWidth = visible ? width - inboxWidth - gap + right : null;
  const mainFrame = useMemo(
    () =>
      mainWidth == null
        ? frame
        : {
            ...frame,
            width: mainWidth,
            x: frame.x + left + inboxWidth + gap,
          },
    [frame, mainWidth, left, inboxWidth, gap]
  );
  const mainInsets = useMemo(
    () => (visible && left ? { ...insets, left: 0 } : insets),
    [insets, left, visible]
  );

  return (
    <XStack flex={1} backgroundColor="$background" gap={visible ? gap : 0}>
      {visible && (
        <NavigationProvider navigation={navigation} route={route}>
          <SplitInbox
            route={route}
            width={inboxWidth}
            collapsed={rail}
            onToggle={gap ? undefined : () => setCollapsed(!collapsed)}
          />
        </NavigationProvider>
      )}
      <View flex={1} minWidth={0} overflow="hidden">
        <SplitEditorContext.Provider value={enabled ? setEditing : null}>
          <SplitWidthContext.Provider value={mainWidth}>
            <SafeAreaFrameContext.Provider value={mainFrame}>
              <SafeAreaInsetsContext.Provider value={mainInsets}>
                {children}
              </SafeAreaInsetsContext.Provider>
            </SafeAreaFrameContext.Provider>
          </SplitWidthContext.Provider>
        </SplitEditorContext.Provider>
      </View>
    </XStack>
  );
}
