import type * as db from '@tloncorp/shared/db';
import { Pressable, Text } from '@tloncorp/ui';
import { memo } from 'react';
import { View, XStack, YStack } from 'tamagui';

import {
  type WorkspacePreview,
  useWorkspacePreview,
} from '../../hooks/useWorkspacePreview';
import { Badge } from '../../ui/components/Badge';
import { ListItem } from '../../ui/components/ListItem';
import { UnreadDot } from '../../ui/components/UnreadDot';
import { useChatTitle } from '../../ui/utils/channelUtils';
import { useAndroidTextKey } from './windowLayout';

export type ChatActions = {
  onPress: (chat: db.Chat) => void;
  onLongPress?: (chat: db.Chat) => void;
};

type Props = ChatActions & {
  chat: db.Chat;
  variant: 'dock' | 'tile' | 'icon' | 'compact' | 'row' | 'card';
  selected?: boolean;
};

export const ChatShortcut = memo(function ChatShortcut(props: Props) {
  return props.chat.type === 'group' && !props.chat.isPending ? (
    <WorkspaceShortcut {...props} group={props.chat.group} />
  ) : (
    <Shortcut {...props} />
  );
});

// Show the same activity and unread count as the main chat this opens.
// Direct messages don't need workspace activity subscriptions.
function WorkspaceShortcut({ group, ...props }: Props & { group: db.Group }) {
  const preview = useWorkspacePreview(group);
  return <Shortcut {...props} preview={preview} />;
}

function Shortcut({
  chat,
  variant,
  selected = false,
  onPress,
  onLongPress,
  preview,
}: Props & { preview?: WorkspacePreview | null }) {
  const group = chat.type === 'group' ? chat.group : null;
  const textKey = useAndroidTextKey();
  const channel = chat.type === 'channel' ? chat.channel : null;
  const invite = chat.isPending || channel?.isDmInvite;
  const title = useChatTitle(channel, group) || chat.id;
  const lastPost = preview
    ? preview.post
    : (group?.lastPost ?? channel?.lastPost);
  const count = preview?.unreadCount ?? chat.unreadCount;
  const notify = preview?.notify ?? (group ?? channel)?.unread?.notify;
  const dock = variant === 'dock' || variant === 'tile' || variant === 'icon';
  const card = variant === 'card';
  const compact = variant === 'compact';
  const size = dock ? '$4xl' : compact ? '$2xl' : '$3xl';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={
        invite
          ? `${title}, Invite`
          : count
            ? `${title}, ${count} unread`
            : title
      }
      testID={`PassportChat-${chat.id}`}
      onPress={() => onPress(chat)}
      onLongPress={onLongPress && (() => onLongPress(chat))}
      minHeight={variant === 'icon' ? 52 : 48}
      flexGrow={card || compact ? 1 : 0}
      width={variant === 'icon' ? 52 : variant === 'dock' ? 60 : '100%'}
      alignItems="center"
      flexDirection={dock ? 'column' : 'row'}
      justifyContent={dock ? 'center' : 'flex-start'}
      gap={dock ? '$xs' : '$m'}
      paddingVertical={variant === 'icon' ? 0 : card ? '$l' : '$m'}
      paddingHorizontal={dock ? 0 : '$m'}
      borderRadius="$l"
      backgroundColor={card || compact ? '$secondaryBackground' : 'transparent'}
      pressStyle={{ opacity: 0.65 }}
    >
      {/* Mount the fill with its radius so Fabric preserves the corners
          when selection moves between pins and recycled rows. */}
      {selected && (
        <View
          pointerEvents="none"
          position="absolute"
          inset={0}
          borderRadius="$l"
          backgroundColor="$positiveBackground"
        />
      )}
      <View flexShrink={0}>
        {group ? (
          <ListItem.GroupIcon
            model={group}
            size={size}
            membersLayout={dock || variant === 'row' ? 'compact' : 'default'}
          />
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
          key={textKey}
          flex={dock ? undefined : 1}
          maxWidth="100%"
          minWidth={0}
          gap={variant === 'row' ? 6 : '$xs'}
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
            {!dock && !compact && invite ? (
              <Badge text="Invite" />
            ) : (
              !dock &&
              !compact &&
              count > 0 && (
                <Badge
                  size="micro"
                  type={notify ? 'positive' : 'neutral'}
                  text={count > 99 ? '99+' : String(count)}
                />
              )
            )}
          </XStack>
          {!invite &&
            (card || variant === 'row') &&
            (preview?.line ? (
              <ListItem.ChatSubtitle>{preview.line}</ListItem.ChatSubtitle>
            ) : lastPost && !lastPost.isDeleted ? (
              <ListItem.PostPreview post={lastPost} showAuthor={false} chat />
            ) : null)}
        </YStack>
      )}
    </Pressable>
  );
}
