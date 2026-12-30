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
  variant: 'tile' | 'row';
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
  const tile = variant === 'tile';
  const size = tile ? '$4xl' : '$3xl';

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
      minHeight={48}
      width="100%"
      alignItems="center"
      flexDirection={tile ? 'column' : 'row'}
      justifyContent={tile ? 'center' : 'flex-start'}
      gap={tile ? '$xs' : '$m'}
      paddingVertical="$m"
      paddingHorizontal={tile ? 0 : '$m'}
      borderRadius="$l"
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
            membersLayout="compact"
          />
        ) : channel ? (
          <ListItem.ChannelIcon model={channel} size={size} />
        ) : null}
        {tile && count > 0 && (
          <UnreadDot
            position="absolute"
            top={-2}
            right={-2}
            color={notify ? 'primary' : 'neutral'}
          />
        )}
      </View>
      <YStack
        key={textKey}
        flex={tile ? undefined : 1}
        maxWidth="100%"
        minWidth={0}
        gap={variant === 'row' ? 6 : '$xs'}
      >
        <XStack
          alignItems="center"
          gap="$xs"
          justifyContent={tile ? 'center' : 'flex-start'}
        >
          <Text
            numberOfLines={1}
            size={tile ? '$label/s' : '$label/l'}
            color={selected ? '$positiveActionText' : '$primaryText'}
            fontWeight={selected || count > 0 ? '600' : '400'}
            flexShrink={1}
          >
            {title}
          </Text>
          {!tile && invite ? (
            <Badge text="Invite" />
          ) : (
            !tile &&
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
          !tile &&
          (preview?.line ? (
            <ListItem.ChatSubtitle>{preview.line}</ListItem.ChatSubtitle>
          ) : lastPost && !lastPost.isDeleted ? (
            <ListItem.PostPreview post={lastPost} showAuthor={false} chat />
          ) : null)}
      </YStack>
    </Pressable>
  );
}
