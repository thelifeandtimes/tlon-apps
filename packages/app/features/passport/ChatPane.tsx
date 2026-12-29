import { useIsFocused } from '@react-navigation/native';
import type * as db from '@tloncorp/shared/db';
import * as store from '@tloncorp/shared/store';
import { Icon, Pressable, Text } from '@tloncorp/ui';
import { memo, useCallback, useMemo } from 'react';
import { FlatList, Keyboard, TextInput } from 'react-native';
import { XStack, YStack, useTheme } from 'tamagui';

import { useChatSearch } from '../../hooks/useChatSearch';
import { useShownTabBarPins } from '../../hooks/useTabBarPins';
import { useRootNavigation } from '../../navigation/utils';
import { useCalm } from '../../ui/contexts/appDataContext';
import { ChatShortcut } from './ChatShortcut';
import { chatDestinations, selectedChatId } from './destinations';
import { openChatShortcut } from './openChatShortcut';

const keyForChat = (chat: db.Chat) => chat.id;

export const ChatPane = memo(function ChatPane({
  channel,
  presentation,
  bookPageWidth,
  query = '',
  onChangeQuery,
  onPick,
}: {
  channel: db.Channel;
  bookPageWidth?: number;
  presentation: 'list' | 'picker' | 'rail' | 'strip';
  query?: string;
  onChangeQuery?: (value: string) => void;
  onPick: () => void;
}) {
  const focused = useIsFocused();
  const { data } = store.useCurrentChats({ enabled: focused });
  const root = useRootNavigation();
  const pins = useShownTabBarPins();
  const { disableNicknames } = useCalm();
  const theme = useTheme();
  const chats = useMemo(() => chatDestinations(data), [data]);
  const selected = selectedChatId(chats, channel);
  const { isSearching, results } = useChatSearch({
    chats,
    searchQuery: query,
    debounceMs: 120,
    disableNicknames,
  });

  const select = useCallback(
    (chat: db.Chat) => {
      Keyboard.dismiss();
      onPick();
      void openChatShortcut(chat, channel.id, pins, root);
    },
    [channel.id, root, pins, onPick]
  );

  const list = presentation === 'list' || presentation === 'picker';
  const horizontal = presentation === 'strip';
  // In book posture the dock has a page of its own, enough for a grid
  // of 60pt shortcuts with 8pt spacing and margins.
  const columns =
    presentation === 'rail' && bookPageWidth
      ? Math.max(1, Math.floor((bookPageWidth - 8) / 68))
      : 1;
  const renderItem = useCallback(
    ({ item }: { item: db.Chat }) => (
      <ChatShortcut
        chat={item}
        variant={list ? 'row' : horizontal ? 'icon' : 'dock'}
        selected={item.id === selected}
        onPress={select}
      />
    ),
    [horizontal, list, select, selected]
  );

  return (
    <YStack
      flex={1}
      gap="$s"
      paddingTop={horizontal ? 0 : '$s'}
      testID={`ChatPane-${presentation}`}
    >
      {list && (
        <XStack alignItems="center">
          <XStack
            flex={1}
            minWidth={0}
            backgroundColor="$secondaryBackground"
            borderRadius="$l"
            alignItems="center"
            gap="$s"
            paddingLeft="$m"
            marginHorizontal="$m"
          >
            <Icon type="Search" size="$s" color="$secondaryText" />
            <TextInput
              testID="PassportSearch"
              placeholder="Find a chat"
              accessibilityLabel="Find a chat"
              autoCapitalize="none"
              autoCorrect={false}
              placeholderTextColor={theme.secondaryText.val}
              style={{
                flex: 1,
                minWidth: 0,
                minHeight: 44,
                fontSize: 16,
                color: theme.primaryText.val,
              }}
              returnKeyType="search"
              value={query}
              onChangeText={onChangeQuery}
            />
            {query.length > 0 && (
              <Pressable
                width={44}
                minHeight={44}
                alignItems="center"
                justifyContent="center"
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                onPress={() => onChangeQuery?.('')}
              >
                <Icon type="Close" size="$m" color="$secondaryText" />
              </Pressable>
            )}
          </XStack>
          {presentation === 'picker' && (
            <Pressable
              minHeight={48}
              justifyContent="center"
              paddingHorizontal="$m"
              accessibilityRole="button"
              onPress={() => {
                Keyboard.dismiss();
                onPick();
              }}
            >
              <Text size="$label/l" color="$positiveActionText">
                Done
              </Text>
            </Pressable>
          )}
        </XStack>
      )}
      <FlatList
        key={`${presentation}-${columns}`}
        data={list && isSearching ? results : chats}
        keyExtractor={keyForChat}
        horizontal={horizontal}
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? { gap: 8 } : undefined}
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          paddingHorizontal: 8,
          alignItems: list ? 'stretch' : columns > 1 ? 'flex-start' : 'center',
          gap: columns > 1 ? 8 : 2,
        }}
        renderItem={renderItem}
        ListEmptyComponent={
          list ? (
            <Text size="$label/m" color="$secondaryText" padding="$l">
              {isSearching ? 'No matching chats' : 'No other chats yet'}
            </Text>
          ) : undefined
        }
      />
    </YStack>
  );
});
