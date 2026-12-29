import { FlashList, FlashListRef, ListRenderItem } from '@shopify/flash-list';
import * as db from '@tloncorp/shared/db';
import { Icon, Pressable, Text } from '@tloncorp/ui';
import { isEqual } from 'lodash';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { View, XStack, getTokenValue } from 'tamagui';

import { SectionedChatData } from '../../hooks/useFilteredChats';
import { usePinnedChatOrdering } from '../../hooks/usePinnedChatOrdering';
import { useRenderCount } from '../../hooks/useRenderCount';
import { useTopLevelTabBarContentInset } from '../../navigation/useTopLevelTabBarContentInset';
import {
  ChatListItem,
  InteractableChatListItem,
  SectionListHeader,
  useChatOptions,
} from '../../ui';
import { PinnedShortcuts } from '../passport/PinnedShortcuts';
import { ChatShortcut } from '../passport/ChatShortcut';
import type { PassportMode } from '../passport/layout';
import {
  ChatListItemData,
  PINNED_SECTION_TITLE,
  buildChatListFlashListProps,
  getChatKey,
  getItemType,
  isSectionHeader,
  splitPinnedSection,
} from './ChatList.helpers';
import { SortablePinnedChats } from './SortablePinnedChats';

export type { ChatListItemData } from './ChatList.helpers';
export { getChatKey, getItemType, isSectionHeader } from './ChatList.helpers';

export const ChatList = React.memo(function ChatListComponent({
  data,
  allPinnedChats,
  onPressItem,
  onLoad,
  disableScrollAnchoring,
  scrollerTestID,
  scrollRef,
  pinnedLayout,
}: {
  data: SectionedChatData;
  // Full unfiltered pinned set (for filtered-tab full-order reconstruction). If
  // omitted, the visible pinned subset is used (correct for full-set views).
  allPinnedChats?: db.Chat[];
  onPressItem?: (chat: db.Chat) => void;
  onLoad?: () => void;
  disableScrollAnchoring?: boolean;
  scrollerTestID?: string;
  scrollRef?: React.RefObject<FlashListRef<ChatListItemData> | null>;
  pinnedLayout?: {
    mode: PassportMode;
    width: number;
    pane: number;
    gap: number;
    selectedChatId?: string;
  };
}) {
  const bottomContentInset = useTopLevelTabBarContentInset();
  const compact = pinnedLayout?.mode === 'passportSplit';
  const selectedChatId = pinnedLayout?.selectedChatId;
  // The pinned section renders as the FlashList ListHeaderComponent (sortable),
  // and only the non-pinned sections feed the virtualized list (TLON-5948 §5.5).
  const { pinned, rest } = useMemo(() => splitPinnedSection(data), [data]);

  // Sort mode is owned here so a single toggle in the pinned header serves every
  // surface (mobile, Home, Messages) with no per-call-site wiring.
  const [isSortMode, setIsSortMode] = useState(false);
  // Force-exit sort mode when the pinned section disappears (search, or the last
  // pin removed mid-sort).
  useEffect(() => {
    if (pinned.length === 0 && isSortMode) {
      setIsSortMode(false);
    }
  }, [pinned.length, isSortMode]);

  const { sortableItems, handleReorder } = usePinnedChatOrdering({
    allPinned: allPinnedChats ?? pinned,
    visiblePinned: pinned,
  });

  const flashListProps = useMemo(
    () => buildChatListFlashListProps({ data: rest, disableScrollAnchoring }),
    [rest, disableScrollAnchoring]
  );
  const listItems: ChatListItemData[] = flashListProps.data;

  const { open } = useChatOptions();
  const handleLongPress = useCallback(
    (item: db.Chat) => {
      if (!item.isPending) {
        open(item.id, item.type);
      }
    },
    [open]
  );

  // removed the use of useStyle here because it was causing FlashList to
  // peg the CPU and freeze the app on web
  // see: https://github.com/Shopify/flash-list/pull/852
  const contentContainerStyle = {
    padding: getTokenValue(compact ? '$s' : '$l', 'size'),
    paddingBottom: bottomContentInset,
  };

  const listItemHoverStyle = useMemo(
    () => ({ backgroundColor: '$secondaryBackground' }),
    []
  );

  // A single interactive chat row, shared by the virtualized rest-list and the
  // non-sort-mode pinned block in the header.
  //
  // The testIDs below fall back with `||`, not `??`: a quick group is created
  // with an empty-string title (see `createDefaultGroup`), which `??` would
  // keep, collapsing the testID to `ChatListItem--unpinned` while the row still
  // renders as 'Untitled workspace'. Keep the group fallback in step with the
  // rendered title and with `GroupListItem`.
  const renderChat = useCallback(
    (item: db.Chat) => {
      if (compact && onPressItem) {
        return (
          <ChatShortcut
            chat={item}
            variant="row"
            selected={item.id === selectedChatId}
            onPress={onPressItem}
            onLongPress={handleLongPress}
          />
        );
      }
      if (item.type === 'channel' && !item.isPending) {
        return (
          <InteractableChatListItem
            model={item}
            onPress={onPressItem}
            onLongPress={handleLongPress}
            hoverStyle={listItemHoverStyle}
            testID={`ChatListItem-${item.channel.title || item.channel.id}-${item.pin ? 'pinned' : 'unpinned'}`}
          />
        );
      } else if (item.type === 'group' && !item.isPending) {
        return (
          <InteractableChatListItem
            model={item}
            onPress={onPressItem}
            onLongPress={handleLongPress}
            hoverStyle={listItemHoverStyle}
            testID={`ChatListItem-${item.group.title || 'Untitled workspace'}-${item.pin ? 'pinned' : 'unpinned'}`}
          />
        );
      } else {
        return (
          <ChatListItem
            model={item}
            onPress={onPressItem}
            onLongPress={handleLongPress}
            disableOptions={item.isPending}
            hoverStyle={listItemHoverStyle}
          />
        );
      }
    },
    [onPressItem, handleLongPress, listItemHoverStyle, compact, selectedChatId]
  );

  const renderItem: ListRenderItem<ChatListItemData> = useCallback(
    ({ item }) => {
      if (isSectionHeader(item)) {
        return (
          <SectionListHeader>
            <SectionListHeader.Text>{item.title}</SectionListHeader.Text>
          </SectionListHeader>
        );
      }
      return renderChat(item);
    },
    [renderChat]
  );

  // Move pins out of the scrolling header only if there is a second list
  // to read alongside them. Keep the main FlashList mounted across resizes.
  const split =
    !compact &&
    !!pinnedLayout?.pane &&
    pinned.length > 0 &&
    listItems.some((item) => !isSectionHeader(item));
  const docked =
    split &&
    pinnedLayout?.mode === 'passportDock' &&
    !pinnedLayout.gap &&
    !isSortMode;
  const toggleSort = useCallback(() => setIsSortMode((v) => !v), []);

  const pinnedHeader = useMemo(() => {
    if (pinned.length === 0) {
      return null;
    }
    return (
      <>
        {docked ? (
          <Pressable
            testID="PinnedSortToggle"
            accessibilityRole="button"
            accessibilityLabel="Sort pinned chats"
            onPress={toggleSort}
            alignItems="center"
            justifyContent="center"
            minHeight={48}
          >
            <Icon type="Sorter" color="$secondaryText" size="$m" />
          </Pressable>
        ) : (
          <SectionListHeader
            flexDirection="row"
            justifyContent="space-between"
            alignItems="center"
          >
            <SectionListHeader.Text>
              {PINNED_SECTION_TITLE}
            </SectionListHeader.Text>
            <Pressable
              onPress={toggleSort}
              accessibilityRole="button"
              hitSlop={10}
              testID="PinnedSortToggle"
            >
              <Text size="$label/s" color="$positiveActionText">
                {isSortMode ? 'Done' : 'Sort'}
              </Text>
            </Pressable>
          </SectionListHeader>
        )}
        {isSortMode ? (
          <SortablePinnedChats
            items={sortableItems}
            onReorder={handleReorder}
          />
        ) : pinnedLayout && onPressItem ? (
          <PinnedShortcuts
            mode={pinnedLayout.mode}
            selectedChatId={pinnedLayout.selectedChatId}
            width={pinnedLayout.width}
            inPane={split}
            pinned={pinned}
            onPress={onPressItem}
            onLongPress={handleLongPress}
          />
        ) : (
          pinned.map((chat) => (
            <React.Fragment key={getChatKey(chat)}>
              {renderChat(chat)}
            </React.Fragment>
          ))
        )}
      </>
    );
  }, [
    pinned,
    docked,
    toggleSort,
    isSortMode,
    sortableItems,
    handleReorder,
    pinnedLayout,
    onPressItem,
    split,
    handleLongPress,
    renderChat,
  ]);

  useRenderCount('ChatList');

  const list = (
    <FlashList
      ref={scrollRef}
      data={listItems}
      contentContainerStyle={contentContainerStyle}
      keyExtractor={getChatKey}
      renderItem={renderItem}
      getItemType={getItemType}
      ListHeaderComponent={split ? null : pinnedHeader}
      onLoad={onLoad ? () => onLoad() : undefined}
      testID={scrollerTestID}
      maintainVisibleContentPosition={
        flashListProps.maintainVisibleContentPosition
      }
    />
  );
  if (!pinnedLayout) return list;
  const trailing = pinnedLayout.mode === 'passportThreads';
  return (
    <XStack
      flex={1}
      flexDirection={trailing ? 'row-reverse' : 'row'}
      gap={split ? pinnedLayout.gap : 0}
    >
      {split && (
        <View
          // A drag handle, timestamp and title need a wider row than a
          // shortcut. Give the sorting list up to half of the inner display.
          width={
            isSortMode && !pinnedLayout.gap
              ? Math.min(360, pinnedLayout.width / 2)
              : pinnedLayout.pane
          }
          borderColor="$border"
          borderLeftWidth={trailing ? StyleSheet.hairlineWidth : 0}
          borderRightWidth={trailing ? 0 : StyleSheet.hairlineWidth}
        >
          <ScrollView
            testID="PassportPins"
            contentContainerStyle={{
              paddingHorizontal: docked ? 0 : 8,
              paddingBottom: bottomContentInset,
            }}
          >
            {pinnedHeader}
          </ScrollView>
        </View>
      )}
      <View flex={1} minWidth={0}>
        {list}
      </View>
    </XStack>
  );
}, isEqual);
