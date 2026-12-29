import { useIsFocused } from '@react-navigation/native';
import type * as db from '@tloncorp/shared/db';
import { usePostsByIds } from '@tloncorp/shared/store';
import { Icon, Pressable, Text } from '@tloncorp/ui';
import { memo, useMemo } from 'react';
import { SectionList } from 'react-native';
import { XStack, YStack } from 'tamagui';

import { ContactAvatar } from '../../ui/components/Avatar';
import { useContactName } from '../../ui/components/ContactNameV2';
import { ListItem } from '../../ui/components/ListItem';
import {
  useContactIndex,
  useCurrentUserId,
} from '../../ui/contexts/appDataContext';
import { threadDestinations } from './destinations';

type Props = {
  canReply: boolean;
  postIds: string[];
  selectedId?: string;
  channelId: string;
  hostUserId?: string | null;
  onPress: (post: db.Post) => void;
  unreadCounts?: ReadonlyMap<string, number>;
};

export const ThreadPane = memo(function ThreadPane({
  canReply,
  postIds,
  selectedId,
  channelId,
  hostUserId,
  onPress,
  unreadCounts,
}: Props) {
  const currentUser = useCurrentUserId();
  const contacts = useContactIndex();
  const focused = useIsFocused();
  const {
    data: currentPosts,
    isPending,
    isError,
  } = usePostsByIds(focused ? postIds : [], { partial: true });
  const sections = useMemo(() => {
    const { active, recent } = threadDestinations(
      currentPosts ?? null,
      channelId,
      currentUser,
      { contacts, canReply, hostUserId, unreadCounts }
    );
    if (unreadCounts) {
      return [
        {
          title: 'Unread threads',
          data: active.filter((p) => unreadCounts.has(p.id)),
        },
        {
          title: 'Past threads',
          data: active.filter((p) => !unreadCounts.has(p.id)),
        },
      ].filter(({ data }) => data.length);
    }
    return [
      { title: 'Active threads', data: active },
      { title: 'Start a thread', data: recent },
    ].filter(({ data }) => data.length);
  }, [
    canReply,
    channelId,
    contacts,
    currentUser,
    hostUserId,
    currentPosts,
    unreadCounts,
  ]);

  return (
    <SectionList
      testID="ThreadPane"
      sections={sections}
      keyboardShouldPersistTaps="handled"
      keyExtractor={(post) => post.id}
      stickySectionHeadersEnabled={false}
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
        <ThreadRow
          post={item}
          unread={unreadCounts?.get(item.id)}
          selected={item.id === selectedId}
          onPress={onPress}
        />
      )}
      ListEmptyComponent={
        isPending || isError ? (
          <Text color="$secondaryText" size="$label/m" padding="$l">
            {isPending
              ? 'Loading discussions…'
              : 'Couldn’t load discussions. Reopen Threads to try again.'}
          </Text>
        ) : (
          <YStack padding="$l" gap="$m">
            <Text size="$label/l">No discussions yet</Text>
            <Text size="$label/m" color="$secondaryText">
              {unreadCounts
                ? 'Replies to messages in this channel will appear here.'
                : 'Messages and their replies will appear here as you read.'}
            </Text>
          </YStack>
        )
      }
    />
  );
});

function ThreadRow({
  post,
  unread,
  selected,
  onPress,
}: Pick<Props, 'onPress'> & {
  post: db.Post;
  selected: boolean;
  unread?: number;
}) {
  const author = useContactName(post.authorId);
  const count = Math.max(post.replyCount ?? 0, unread ?? 0);
  const discussion = count > 0 || unread != null;
  return (
    <Pressable
      testID={`ThreadShortcut-${post.id}`}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityHint={discussion ? 'Open thread' : 'Start a thread'}
      onPress={() => onPress(post)}
      minHeight={48}
      borderRadius="$l"
      padding="$m"
      gap="$s"
      backgroundColor={selected ? '$positiveBackground' : 'transparent'}
      pressStyle={{ backgroundColor: '$secondaryBackground' }}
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
      {discussion && (
        <XStack gap="$xs" alignItems="center">
          <Icon type="Reply" size="$s" color="$positiveActionText" />
          <Text size="$label/s" color="$positiveActionText">
            {count
              ? `${count} ${count === 1 ? 'reply' : 'replies'}`
              : 'New activity'}
            {unread ? ` · ${unread} unread` : ''}
          </Text>
        </XStack>
      )}
    </Pressable>
  );
}
