import type * as db from '@tloncorp/shared/db';
import { Pressable, Text } from '@tloncorp/ui';
import { memo } from 'react';
import { View, XStack, YStack } from 'tamagui';

import { Badge } from '../../ui/components/Badge';
import { ListItem } from '../../ui/components/ListItem';
import { UnreadDot } from '../../ui/components/UnreadDot';
import { useChatTitle } from '../../ui/utils/channelUtils';

export type ChatActions = {
  onPress: (chat: db.Chat) => void;
  onLongPress?: (chat: db.Chat) => void;
};

export const ChatShortcut = memo(function ChatShortcut({
  chat,
  variant,
  selected = false,
  onPress,
  onLongPress,
}: ChatActions & {
  chat: db.Chat;
  variant: 'dock' | 'icon' | 'compact' | 'row' | 'card';
  selected?: boolean;
}) {
  const group = chat.type === 'group' ? chat.group : null;
  const channel = chat.type === 'channel' ? chat.channel : null;
  const title = useChatTitle(channel, group) || chat.id;
  const lastPost = group?.lastPost ?? channel?.lastPost;
  const count = chat.unreadCount;
  const notify = (group ?? channel)?.unread?.notify;
  const dock = variant === 'dock' || variant === 'icon';
  const card = variant === 'card';
  const compact = variant === 'compact';
  const size = variant === 'dock' ? '$4xl' : compact ? '$2xl' : '$3xl';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={count ? `${title}, ${count} unread` : title}
      testID={`PassportChat-${chat.id}`}
      onPress={() => onPress(chat)}
      onLongPress={onLongPress && (() => onLongPress(chat))}
      minHeight={48}
      width={variant === 'icon' ? 48 : dock ? 60 : '100%'}
      alignItems="center"
      flexDirection={dock ? 'column' : 'row'}
      justifyContent={dock ? 'center' : 'flex-start'}
      gap={dock ? '$xs' : '$m'}
      paddingVertical={card ? '$l' : '$m'}
      paddingHorizontal={dock ? 0 : '$m'}
      borderRadius="$l"
      backgroundColor={
        selected
          ? '$positiveBackground'
          : card || compact
            ? '$secondaryBackground'
            : '$transparent'
      }
      pressStyle={{ opacity: 0.65 }}
    >
      <View flexShrink={0}>
        {group ? (
          <ListItem.GroupIcon model={group} size={size} />
        ) : channel ? (
          <ListItem.ChannelIcon model={channel} size={size} />
        ) : null}
        {(dock || compact) && count > 0 && (
          <UnreadDot
            position="absolute"
            top={-2}
            right={-2}
            color={notify ? 'primary' : 'neutral'}
          />
        )}
      </View>
      {variant !== 'icon' && (
        <YStack
          flex={dock ? undefined : 1}
          maxWidth="100%"
          minWidth={0}
          gap="$xs"
        >
          <XStack
            alignItems="center"
            gap="$xs"
            justifyContent={dock ? 'center' : 'flex-start'}
          >
            <Text
              numberOfLines={1}
              size={dock ? '$label/s' : compact ? '$label/m' : '$label/l'}
              color={selected ? '$positiveActionText' : '$primaryText'}
              fontWeight={selected || count > 0 ? '600' : '400'}
              flexShrink={1}
            >
              {title}
            </Text>
            {!dock && !compact && count > 0 && (
              <Badge
                size="micro"
                type={notify ? 'positive' : 'neutral'}
                text={count > 99 ? '99+' : String(count)}
              />
            )}
          </XStack>
          {(card || variant === 'row') && !!lastPost && !lastPost.isDeleted && (
            <ListItem.PostPreview post={lastPost} showAuthor={false} chat />
          )}
        </YStack>
      )}
    </Pressable>
  );
});
