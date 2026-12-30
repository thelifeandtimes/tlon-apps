import * as store from '@tloncorp/shared/store';
import { Icon, Pressable } from '@tloncorp/ui';
import { type ReactNode, useCallback } from 'react';
import { Keyboard, ScrollView, StyleSheet } from 'react-native';
import { View } from 'tamagui';

import { useBotDmTab } from '../../hooks/useBotDmTab';
import {
  useTabBarPinTarget,
  useUnseenActivityCount,
} from '../../hooks/useTabBarPins';
import {
  PINNED_TABS,
  TOP_LEVEL_TABS,
  type TopLevelTabName,
  getTopLevelTabRoute,
  trackTopLevelTabSelection,
} from '../../navigation/topLevelTabs';
import { useNavigation } from '../../navigation/utils';
import { ContactAvatar } from '../../ui/components/Avatar';
import { ListItem } from '../../ui/components/ListItem';
import { UnreadDot } from '../../ui/components/UnreadDot';
import { useChatTitle } from '../../ui/utils/channelUtils';

type TabProps = {
  tab: TopLevelTabName;
  selected: boolean;
  onPress: (tab: TopLevelTabName) => void;
};

function Tab({
  tab,
  selected,
  onPress,
  children,
  title,
  unread,
}: TabProps & { children: ReactNode; title?: string; unread?: boolean }) {
  const label = title || TOP_LEVEL_TABS[tab].title;
  return (
    <Pressable
      testID={`SplitTab-${tab}`}
      accessibilityRole="tab"
      accessibilityLabel={unread ? `${label}, unread` : label}
      accessibilityState={{ selected }}
      onPress={() => onPress(tab)}
      minWidth={44}
      minHeight={48}
      maxHeight={56}
      flexGrow={1}
      alignItems="center"
      justifyContent="center"
    >
      {/* Android Fabric can drop the radius when a transparent background
          becomes opaque. Mount just the pill so the icon stays in place. */}
      {selected && (
        <View
          pointerEvents="none"
          position="absolute"
          width={64}
          maxWidth="90%"
          height={32}
          borderRadius={16}
          backgroundColor="$secondaryBackground"
        />
      )}
      <View width={44} height={36} alignItems="center" justifyContent="center">
        {children}
        {unread && <UnreadDot position="absolute" top={3} right={5} />}
      </View>
    </Pressable>
  );
}

function PinnedTab({ id, ...props }: TabProps & { id: string }) {
  const target = useTabBarPinTarget(id);
  const title = useChatTitle(target?.channel, target?.group);
  const channelUnread = store.useChannelHasUnread(target?.channel?.id);
  const { data: groupUnread } = store.useGroupUnread({
    groupId: target?.isGroup ? id : '',
  });
  return (
    <Tab
      {...props}
      title={title ?? id}
      unread={
        target?.isGroup
          ? !!groupUnread?.count || !!groupUnread?.notify
          : channelUnread
      }
    >
      {target?.channel ? (
        <ListItem.ChannelIcon model={target.channel} size="$2xl" />
      ) : target?.group ? (
        <ListItem.GroupIcon
          model={target.group}
          size="$2xl"
          membersLayout="compact"
        />
      ) : (
        <Icon type="Pin" size="$l" />
      )}
    </Tab>
  );
}

export function SplitTabs({
  pins,
  activeTab,
  collapsed,
  onShowInbox,
}: {
  pins: string[];
  activeTab?: string;
  collapsed: boolean;
  onShowInbox?: () => void;
}) {
  const navigation = useNavigation();
  const bot = useBotDmTab();
  const botUnread = store.useChannelHasUnread(
    bot.enabled ? bot.channelId : undefined
  );
  const unseen = useUnseenActivityCount();
  const select = useCallback(
    (tab: TopLevelTabName) => {
      Keyboard.dismiss();
      if (tab === 'ChatList') onShowInbox?.();
      if (activeTab === tab) return;
      trackTopLevelTabSelection(tab);
      const { name, params } = getTopLevelTabRoute(tab);
      navigation.navigate(name, params, { pop: true });
    },
    [activeTab, navigation, onShowInbox]
  );

  return (
    <View
      testID="SplitTabs"
      flex={collapsed ? 1 : undefined}
      borderTopWidth={collapsed ? 0 : StyleSheet.hairlineWidth}
      borderColor="$border"
    >
      <ScrollView
        horizontal={!collapsed}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: collapsed ? 'flex-end' : 'flex-start',
          paddingVertical: 4,
        }}
      >
        {bot.enabled && (
          <Tab
            tab="BotChat"
            selected={activeTab === 'BotChat'}
            onPress={select}
            unread={botUnread}
          >
            <ContactAvatar contactId={bot.channelId} size="$2xl" />
          </Tab>
        )}
        <Tab
          tab="ChatList"
          title="Home"
          selected={activeTab === 'ChatList'}
          onPress={select}
        >
          <Icon
            type="Home"
            size="$l"
            color={activeTab === 'ChatList' ? '$primaryText' : '$secondaryText'}
          />
        </Tab>
        {pins.map((id, i) => (
          <PinnedTab
            key={id}
            tab={PINNED_TABS[i]}
            id={id}
            selected={activeTab === PINNED_TABS[i]}
            onPress={select}
          />
        ))}
        <Tab
          tab="Activity"
          selected={activeTab === 'Activity'}
          onPress={select}
          unread={unseen > 0}
        >
          <Icon
            type="Notifications"
            size="$l"
            color={activeTab === 'Activity' ? '$primaryText' : '$secondaryText'}
          />
        </Tab>
        <Tab
          tab="Settings"
          selected={activeTab === 'Settings'}
          onPress={select}
        >
          <Icon
            type="Settings"
            size="$l"
            color={activeTab === 'Settings' ? '$primaryText' : '$secondaryText'}
          />
        </Tab>
      </ScrollView>
    </View>
  );
}
