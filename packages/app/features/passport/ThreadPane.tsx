import type * as db from '@tloncorp/shared/db';
import { usePostsByIds } from '@tloncorp/shared/store';
import { Icon, Text } from '@tloncorp/ui';
import { type ReactElement, useRef } from 'react';
import {
  type GestureResponderEvent,
  Pressable,
  SectionList,
} from 'react-native';
import { XStack, YStack } from 'tamagui';

import { ContactAvatar } from '../../ui/components/Avatar';
import { useContactName } from '../../ui/components/ContactNameV2';
import { ListItem } from '../../ui/components/ListItem';
import {
  useContactIndex,
  useCurrentUserId,
} from '../../ui/contexts/appDataContext';
import {
  type ThreadEntry,
  isThreadVisible,
  type threadSections,
} from './destinations';

type RowProps = {
  selectedId?: string;
  channelId: string;
  hostUserId?: string | null;
  onPress: (post: db.Post) => void;
};

type Props = RowProps & {
  sections: ReturnType<typeof threadSections>;
  onEndReached: () => void;
  onScrollBeginDrag: () => void;
  footer: ReactElement | null;
};

// ScrollView cancels an ordinary press once it owns a drag. A short list,
// an edge swipe or a drag that returns to its origin may never reach that
// point. Remember the furthest movement, including the release coordinate.
function useThreadTap(onDrag: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const dragging = useRef(false);
  const cancel = () => {
    start.current = null;
  };
  const drag = () => {
    cancel();
    if (!dragging.current) onDrag();
    dragging.current = true;
  };
  const check = ({ nativeEvent: { pageX, pageY } }: GestureResponderEvent) => {
    const origin = start.current;
    if (!origin) return;
    if (Math.abs(pageY - origin.y) > 8) drag();
    else if (Math.abs(pageX - origin.x) > 8) cancel();
  };
  return {
    drag,
    onTouchStart: ({
      nativeEvent: { pageX, pageY },
    }: GestureResponderEvent) => {
      dragging.current = false;
      start.current = { x: pageX, y: pageY };
    },
    onTouchMove: check,
    onTouchCancel: cancel,
    isTap: (event: GestureResponderEvent) => {
      // Accessibility activation has no touch coordinates.
      if (event.nativeEvent.pageY == null) return true;
      check(event);
      const tapped = start.current !== null;
      cancel();
      return tapped;
    },
  };
}

export function ThreadPane({
  sections,
  onEndReached,
  onScrollBeginDrag,
  footer,
  ...rowProps
}: Props) {
  const gesture = useThreadTap(onScrollBeginDrag);
  return (
    <SectionList
      testID="ThreadPane"
      style={{ flex: 1 }}
      sections={sections}
      windowSize={5}
      keyboardShouldPersistTaps="handled"
      keyExtractor={(thread) => thread.id}
      onScrollBeginDrag={gesture.drag}
      onEndReachedThreshold={0.75}
      onEndReached={onEndReached}
      stickySectionHeadersEnabled={false}
      maintainVisibleContentPosition={{
        minIndexForVisible: 0,
        autoscrollToTopThreshold: 12,
      }}
      contentContainerStyle={{ paddingHorizontal: 8, paddingBottom: 12 }}
      renderSectionHeader={({ section }) => (
        <Text
          accessibilityRole="header"
          color="$secondaryText"
          size="$label/m"
          paddingHorizontal="$m"
          paddingTop="$l"
          paddingBottom="$s"
        >
          {section.title}
        </Text>
      )}
      renderItem={({ item }) => (
        <ThreadRow {...rowProps} entry={item} gesture={gesture} />
      )}
      ListFooterComponent={footer ?? undefined}
      ListEmptyComponent={
        footer ? undefined : (
          <YStack padding="$l" gap="$m">
            <Text size="$label/l">No discussions yet</Text>
            <Text size="$label/m" color="$secondaryText">
              Replies to messages in this channel will appear here.
            </Text>
          </YStack>
        )
      }
    />
  );
}

function ThreadRow({
  entry,
  selectedId,
  channelId,
  hostUserId,
  ...props
}: RowProps & {
  entry: ThreadEntry;
  gesture: ReturnType<typeof useThreadTap>;
}) {
  const contacts = useContactIndex();
  const currentUser = useCurrentUserId();
  const { data, isPending, isError } = usePostsByIds([entry.id]);
  const post = data?.[0];
  if (isPending) return <YStack minHeight={88} />;
  if (isError)
    return (
      <Text padding="$m" color="$secondaryText" size="$label/m">
        Couldn’t load thread
      </Text>
    );
  if (
    !post ||
    !isThreadVisible(post, channelId, currentUser, contacts, hostUserId)
  )
    return null;
  return (
    <ThreadPreview
      {...props}
      post={post}
      selected={post.id === selectedId}
      unread={entry.unreadCount}
    />
  );
}

function ThreadPreview({
  post,
  unread,
  selected,
  onPress,
  gesture,
}: Pick<RowProps, 'onPress'> & {
  post: db.Post;
  selected: boolean;
  unread: number | null;
  gesture: ReturnType<typeof useThreadTap>;
}) {
  const author = useContactName(post.authorId);
  const count = Math.max(post.replyCount ?? 0, unread ?? 0);
  return (
    <Pressable
      testID={`ThreadShortcut-${post.id}`}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityHint="Open thread"
      onTouchStart={gesture.onTouchStart}
      onTouchMove={gesture.onTouchMove}
      onTouchCancel={gesture.onTouchCancel}
      onPress={(event) => {
        if (gesture.isTap(event)) onPress(post);
      }}
      style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}
    >
      <YStack
        pointerEvents="none"
        minHeight={48}
        borderRadius="$l"
        padding="$m"
        gap="$s"
        backgroundColor={selected ? '$positiveBackground' : 'transparent'}
      >
        <XStack alignItems="center" gap="$s">
          <ContactAvatar contactId={post.authorId} size="$2xl" />
          <Text size="$label/m" fontWeight="600" flex={1} numberOfLines={1}>
            {author}
          </Text>
          <ListItem.Time
            size="$label/s"
            time={post.replyTime ?? post.sentAt}
            paddingBottom={0}
          />
        </XStack>
        <Text size="$label/m" numberOfLines={2} color="$secondaryText">
          {post.textContent?.trim() || (post.hasImage ? 'Image' : 'Message')}
        </Text>

        <XStack gap="$xs" alignItems="center">
          <Icon type="Reply" size="$s" color="$positiveActionText" />
          <Text size="$label/s" color="$positiveActionText">
            {count
              ? `${count} ${count === 1 ? 'reply' : 'replies'}`
              : 'New activity'}
            {unread ? ` · ${unread} unread` : ''}
          </Text>
        </XStack>
      </YStack>
    </Pressable>
  );
}
