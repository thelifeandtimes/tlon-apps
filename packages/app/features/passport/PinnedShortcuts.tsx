import type * as db from '@tloncorp/shared/db';
import { ScrollView, useWindowDimensions } from 'react-native';
import { View, XStack } from 'tamagui';

import { type ChatActions, ChatShortcut } from './ChatShortcut';
import type { PassportMode } from './layout';

type Props = ChatActions & {
  pinned: db.Chat[];
  mode: PassportMode;
  inPane: boolean;
  width: number;
};

/** Sort mode still uses the original single-column drag list and its order. */
export function PinnedShortcuts({
  pinned,
  mode,
  inPane,
  width,
  ...actions
}: Props) {
  const { fontScale } = useWindowDimensions();
  if (mode === 'passportDock') {
    const avatars = pinned.map((chat) => (
      <ChatShortcut key={chat.id} chat={chat} variant="dock" {...actions} />
    ));
    return inPane ? (
      <XStack flexWrap="wrap" justifyContent="center" gap="$s">
        {avatars}
      </XStack>
    ) : (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {avatars}
      </ScrollView>
    );
  }

  const cards = mode === 'passportThreads';
  const columns = inPane
    ? 1
    : Math.max(
        1,
        Math.min(
          4,
          Math.floor(
            (width - 24) / ((cards ? 182 : 160) * Math.max(1, fontScale))
          )
        )
      );
  return (
    <XStack flexWrap="wrap" alignItems="stretch">
      {pinned.map((chat) => (
        <View key={chat.id} width={`${100 / columns}%`} padding="$xs">
          <ChatShortcut
            chat={chat}
            variant={cards ? 'card' : inPane ? 'row' : 'compact'}
            {...actions}
          />
        </View>
      ))}
    </XStack>
  );
}
