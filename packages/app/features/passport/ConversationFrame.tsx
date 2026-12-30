import type * as db from '@tloncorp/shared/db';
import { type ReactNode, useCallback } from 'react';
import { Keyboard, Platform } from 'react-native';
import { View } from 'tamagui';

import { ThreadDrawer } from './ThreadDrawer';
import type { PassportPanel } from './usePassportPanel';

type Props = {
  panel: PassportPanel;
  channel: db.Channel;
  hostUserId?: string | null;
  currentThreadId?: string;
  onOpenPost: (post: db.Post) => void;
  children: ReactNode;
};

/** The navigator, message list, composer and their providers stay in place.
 * Opening the thread drawer never resizes the conversation. */
export function ConversationFrame({
  panel,
  channel,
  hostUserId,
  currentThreadId,
  onOpenPost,
  children,
}: Props) {
  const { showSheet, closeSheet } = panel;
  const openThread = useCallback(
    (post: db.Post) => {
      Keyboard.dismiss();
      closeSheet();
      if (post.id !== currentThreadId) onOpenPost(post);
    },
    [onOpenPost, closeSheet, currentThreadId]
  );

  // Keep the same native parent even in Standard. A pinned tab can have
  // an unsaved edit when the user changes layouts from Settings.
  if (Platform.OS === 'web') return children;

  return (
    <View
      flex={1}
      backgroundColor="$background"
      paddingLeft={panel.left}
      paddingRight={panel.right}
    >
      {children}
      {showSheet && (
        <ThreadDrawer
          key={channel.id}
          channelId={channel.id}
          chatWidth={panel.chatWidth}
          hostUserId={hostUserId}
          selectedId={currentThreadId}
          onPress={openThread}
          onClose={closeSheet}
        />
      )}
    </View>
  );
}
