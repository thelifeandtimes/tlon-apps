import { useCallback, useRef } from 'react';
import { Keyboard } from 'react-native';

import { useBotDmTab } from '../../hooks/useBotDmTab';
import { useShownTabBarPins } from '../../hooks/useTabBarPins';
import { getTopLevelTabRoute, useRootNavigation } from '../../navigation/utils';
import { type Shortcut, openChatShortcut } from './openChatShortcut';

/** Inbox and horizontal channel shortcuts must find the same composer. */
export function useSplitShortcut(currentChannel?: string) {
  const root = useRootNavigation();
  const pins = useShownTabBarPins();
  const bot = useBotDmTab();
  const botId = bot.enabled ? bot.channelId : undefined;
  const selection = useRef(0);
  return useCallback(
    (chat: Shortcut) => {
      Keyboard.dismiss();
      const request = ++selection.current;
      void openChatShortcut(chat, currentChannel ?? '', pins, root, {
        botId,
        isCurrent: () => selection.current === request,
        openTab: (tab) => {
          const { name, params } = getTopLevelTabRoute(tab);
          root.navigation.navigate(name, params, { pop: true });
        },
      });
    },
    [botId, currentChannel, pins, root]
  );
}
