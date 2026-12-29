import {
  type NavigationState,
  getFocusedRouteNameFromRoute,
} from '@react-navigation/native';
import type * as db from '@tloncorp/shared/db';
import { Icon, Pressable } from '@tloncorp/ui';
import { useCallback, useRef } from 'react';
import { Keyboard, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, YStack } from 'tamagui';

import {
  useShownTabBarPins,
  useTabBarPinTarget,
} from '../../hooks/useTabBarPins';
import { PINNED_TABS } from '../../navigation/topLevelTabs';
import type { TopLevelTabParamList } from '../../navigation/types';
import { useRootNavigation } from '../../navigation/utils';
import { ChatListScreenView } from '../top/ChatListScreen';
import { SplitTabs } from './SplitTabs';
import { openChatShortcut } from './openChatShortcut';

type Props = {
  route: NavigationState['routes'][number];
  width: number;
  collapsed: boolean;
  onToggle?: () => void;
};

export function SplitInbox({ route, width, collapsed, onToggle }: Props) {
  const { top, left, bottom } = useSafeAreaInsets();
  const root = useRootNavigation();
  const pins = useShownTabBarPins();
  const isTabs = route.name === 'MainTabs';
  const activeTab = isTabs
    ? (getFocusedRouteNameFromRoute(route) ?? 'ChatList')
    : undefined;
  const tabRoute = route.state?.routes[route.state?.index ?? 0];
  const preview =
    activeTab === 'ChatList'
      ? (tabRoute?.params as TopLevelTabParamList['ChatList'])
      : undefined;
  const tabPin = useTabBarPinTarget(
    pins[PINNED_TABS.findIndex((name) => name === activeTab)]
  );
  const params = (isTabs ? tabRoute?.params : route.params) as
    | {
        channelId?: string;
        groupId?: string;
      }
    | undefined;
  const channelId = tabPin?.openChannelId ?? params?.channelId;
  const groupId = tabPin?.group?.id ?? params?.groupId;
  const currentChannel = route.name === 'Post' ? undefined : channelId;
  const selection = useRef(0);
  const select = useCallback(
    (chat: db.Chat) => {
      Keyboard.dismiss();
      const request = ++selection.current;
      void openChatShortcut(
        chat,
        currentChannel ?? '',
        pins,
        root,
        () => selection.current === request
      );
    },
    [currentChannel, pins, root]
  );

  return (
    <YStack
      testID="SplitInbox"
      width={width + left}
      paddingLeft={left}
      paddingTop={top}
      paddingBottom={bottom}
      borderRightWidth={StyleSheet.hairlineWidth}
      borderColor="$border"
      backgroundColor="$background"
    >
      {collapsed && onToggle && (
        <Pressable
          testID="ExpandInbox"
          accessibilityRole="button"
          accessibilityLabel="Show inbox"
          onPress={onToggle}
          minHeight={48}
          alignItems="center"
          justifyContent="center"
        >
          <Icon type="PanelLeft" size="$l" color="$primaryText" />
        </Pressable>
      )}
      <View flex={1} display={collapsed ? 'none' : 'flex'}>
        <ChatListScreenView
          previewGroupId={preview?.previewGroupId}
          previewGroupFromInviteNotification={
            preview?.previewGroupFromInviteNotification
          }
          focusedChannelId={channelId}
          sidebar={{ width, groupId, onCollapse: onToggle, select }}
        />
      </View>
      <SplitTabs
        activeTab={activeTab}
        collapsed={collapsed}
        pins={pins}
        onShowInbox={collapsed ? onToggle : undefined}
      />
    </YStack>
  );
}
