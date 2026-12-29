import { StackActions } from '@react-navigation/native';
import type * as db from '@tloncorp/shared/db';

import {
  PINNED_TABS,
  focusedTabPin,
  isThreadTabHost,
} from '../../navigation/routeHelpers';
import {
  getMainGroupRoute,
  type useRootNavigation,
} from '../../navigation/utils';

export type Shortcut =
  | { type: 'group'; id: string }
  | { type: 'channel'; id: string; channel: db.Channel };
type Navigation = Pick<
  ReturnType<typeof useRootNavigation>,
  'navigation' | 'navigateToChannel'
>;

// A pinned tab and the stack above it can otherwise mount two composers for
// the same draft. Compare channel IDs after resolving the workspace's entry.
export async function openChatShortcut(
  chat: Shortcut,
  currentChannelId: string,
  pins: string[],
  { navigation, navigateToChannel }: Navigation,
  split?: {
    isCurrent: () => boolean;
    botId?: string;
    openTab: (tab: (typeof PINNED_TABS)[number] | 'BotChat') => void;
  }
) {
  if (chat.id === currentChannelId) return;
  const state = navigation.getState();
  const tabIndex = state.routes.findIndex((route) => route.name === 'MainTabs');
  const tabs = state.routes[tabIndex];
  const pin = focusedTabPin(state.routes, pins);
  const groupId = chat.type === 'group' ? chat.id : chat.channel.groupId;
  // A direct channel shortcut may also be the main chat of a pinned group.
  const entry =
    groupId &&
    (chat.type === 'group' ||
      groupId === pin ||
      (split && pins.includes(groupId)))
      ? await getMainGroupRoute(groupId, true)
      : null;
  // A second tap can retarget the same stack route during the lookup.
  const live = navigation.getState();
  const source = state.routes[state.index];
  const active = live.routes[live.index];
  if (
    (split && !split.isCurrent()) ||
    !navigation.isFocused() ||
    source.key !== active.key ||
    source.params !== active.params
  )
    return;

  const mainId = entry?.name === 'Channel' ? entry.params.channelId : undefined;
  const channelId = chat.type === 'group' ? mainId : chat.id;
  if (channelId === currentChannelId) return;
  // Native tabs keep their composers mounted even when another tab is
  // showing. Use that tab for a match, including a group's main chat.
  if (split && channelId) {
    const slot = pins.findIndex(
      (id) => id === channelId || (id === groupId && mainId === channelId)
    );
    const tab = channelId === split.botId ? 'BotChat' : PINNED_TABS[slot];
    if (tab) {
      split.openTab(tab);
      return;
    }
  }
  if (tabs && tabIndex < state.index && channelId) {
    const focused = tabs.state?.routes[tabs.state.index ?? 0];
    const matches =
      pin === channelId ||
      (pin === groupId && mainId === channelId) ||
      (focused?.name === 'BotChat' && isThreadTabHost(tabs, channelId));
    if (matches) {
      navigation.dispatch(StackActions.pop(state.index - tabIndex));
      return;
    }
  }
  if (chat.type === 'channel') {
    navigateToChannel(chat.channel);
  } else if (entry) {
    navigation.navigate(entry);
  }
}
