import {
  NavigationProvider,
  type NavigationState,
  type PartialState,
} from '@react-navigation/native';
import { CompactLayoutContext } from '@tloncorp/ui';
import {
  type ComponentProps,
  type ReactNode,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  SafeAreaFrameContext,
  SafeAreaInsetsContext,
  useSafeAreaFrame,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { View, XStack } from 'tamagui';

import type { RootStackParamList } from '../../navigation/types';
import {
  CreateChatSheet,
  type CreateChatSheetMethods,
} from '../top/CreateChatSheet';
import { SplitInbox } from './SplitInbox';
import {
  SplitCreateChatContext,
  SplitEditorContext,
  SplitWidthContext,
} from './splitContext';
import { usePassportLayout } from './usePassportLayout';
import { useWindowLayout } from './windowLayout';

const destinations = new Set<keyof RootStackParamList>([
  'MainTabs',
  'Channel',
  'DM',
  'GroupDM',
  'Post',
  'GroupChannels',
  'UniversalSearch',
  'ChannelSearch',
  'WorkspaceActivity',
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
  const createSheet = useRef<CreateChatSheetMethods | null>(null);
  const split = mode === 'passportSplit';
  const enabled = split && pane > 0;
  const visible =
    enabled &&
    !editing &&
    destinations.has(route.name as keyof RootStackParamList);
  // Keep controls clear of a physical divider even when closing the inbox
  // would otherwise give the conversation more room.
  const { fold } = useWindowLayout();
  const divider = gap > 0 && !!fold && fold.right > fold.left;
  const rail = collapsed && !divider;
  const inboxWidth = rail ? 56 : pane;
  const spacing = visible && !rail ? gap : 0;
  const mainWidth = visible ? width - inboxWidth - spacing + right : null;
  const mainFrame = useMemo(
    () =>
      mainWidth == null
        ? frame
        : {
            ...frame,
            width: mainWidth,
            x: frame.x + left + inboxWidth + spacing,
          },
    [frame, mainWidth, left, inboxWidth, spacing]
  );
  const mainInsets = useMemo(
    () => (visible && left ? { ...insets, left: 0 } : insets),
    [insets, left, visible]
  );

  return (
    // Native controls still need sheets when the whole window exceeds
    // the desktop breakpoint, including while the inbox is collapsed.
    <CompactLayoutContext.Provider value={mode !== 'off'}>
      <SplitCreateChatContext.Provider value={split ? createSheet : null}>
        <XStack flex={1} backgroundColor="$background" gap={spacing}>
          {visible && (
            <NavigationProvider navigation={navigation} route={route}>
              <SplitInbox
                route={route}
                width={inboxWidth}
                collapsed={rail}
                onToggle={divider ? undefined : () => setCollapsed(!collapsed)}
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
        {split && (
          <NavigationProvider navigation={navigation} route={route}>
            <CreateChatSheet ref={createSheet} />
          </NavigationProvider>
        )}
      </SplitCreateChatContext.Provider>
    </CompactLayoutContext.Provider>
  );
}
