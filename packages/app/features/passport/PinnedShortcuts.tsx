import type * as db from '@tloncorp/shared/db';
import { useWindowDimensions } from 'react-native';
import { View, XStack } from 'tamagui';

import { type ChatActions, ChatShortcut } from './ChatShortcut';

type Props = ChatActions & {
  pinned: db.Chat[];
  width: number;
  selectedChatId?: string;
};

/** Sort mode still uses the original single-column drag list and its order. */
export function PinnedShortcuts({
  pinned,
  width,
  selectedChatId,
  ...actions
}: Props) {
  const { fontScale } = useWindowDimensions();
  // Keep a labelled avatar grid in the same scroll view as the other
  // chats so a long set of pins never strands the inbox below it.
  const columns = Math.max(
    1,
    Math.floor((width - 20) / (60 * Math.max(1, fontScale)))
  );
  return (
    <XStack flexWrap="wrap" testID="SplitPins">
      {pinned.map((chat) => (
        <View key={chat.id} width={`${100 / columns}%`} paddingHorizontal={2}>
          <ChatShortcut
            chat={chat}
            variant="tile"
            selected={selectedChatId === chat.id}
            {...actions}
          />
        </View>
      ))}
    </XStack>
  );
}
