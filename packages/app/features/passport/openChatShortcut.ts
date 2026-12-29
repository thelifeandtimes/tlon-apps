import { StackActions } from '@react-navigation/native';
import type * as db from '@tloncorp/shared/db';

import { focusedTabPin, isThreadTabHost } from '../../navigation/routeHelpers';
import {
  getMainGroupRoute,
  type useRootNavigation,
} from '../../navigation/utils';

type Navigation = Pick<
  ReturnType<typeof useRootNavigation>,
  'navigation' | 'navigateToChannel'
>;

// A pinned tab and the stack above it can otherwise mount two composers for
// the same draft. Compare channel IDs after resolving the workspace's entry.
export async function openChatShortcut(
  chat: db.Chat,
  currentChannelId: string,
  pins: string[],
  { navigation, navigateToChannel }: Navigation,
  isCurrent: () => boolean = () => true
) {
  if (chat.id === currentChannelId) return;
  const state = navigation.getState();
  const tabIndex = state.routes.findIndex((route) => route.name === 'MainTabs');
  const tabs = state.routes[tabIndex];
  const pin = focusedTabPin(state.routes, pins);
  const groupId = chat.type === 'group' ? chat.id : chat.channel.groupId;
  // A direct channel shortcut may also be the main chat of a pinned group.
  const entry =
    groupId && (chat.type === 'group' || groupId === pin)
      ? await getMainGroupRoute(groupId, true)
      : null;
  // A second tap can retarget the same stack route during the lookup.
  const live = navigation.getState();
  const source = state.routes[state.index];
  const active = live.routes[live.index];
  if (
    !isCurrent() ||
    !navigation.isFocused() ||
    source.key !== active.key ||
    source.params !== active.params
  )
    return;

  const mainId = entry?.name === 'Channel' ? entry.params.channelId : undefined;
  const channelId = chat.type === 'group' ? mainId : chat.id;
  if (channelId === currentChannelId) return;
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
