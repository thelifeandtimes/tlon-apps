import { useIsFocused } from '@react-navigation/native';
import type { ComponentProps } from 'react';

import { useNavigateToPost } from '../../navigation/utils';
import { PostScreenView } from '../../ui/components/PostScreenView';
import { useCurrentUserId } from '../../ui/contexts/appDataContext';
import { useCanRead } from '../../ui/utils/channelUtils';
import { ConversationFrame } from './ConversationFrame';
import { usePassportPanel } from './usePassportPanel';

// A sibling discussion reuses the Post route. The usual keyed PostScreen
// owns the reply draft and attachments, and Back returns to the channel.
export function ThreadReader(postProps: ComponentProps<typeof PostScreenView>) {
  const { channel, group, parentPost, negotiationMatch } = postProps;
  const inView = useIsFocused();
  const currentUserId = useCurrentUserId();
  const canRead = useCanRead(channel, currentUserId);
  const panel = usePassportPanel({
    enabled: Boolean(
      canRead &&
      (!channel.groupId || group) &&
      negotiationMatch &&
      !channel.isDmInvite
    ),
    inView,
    editing: !!postProps.editingPost,
    threads: true,
  });
  const navigateToPost = useNavigateToPost();
  return (
    <ConversationFrame
      panel={panel}
      channel={channel}
      hostUserId={group?.hostUserId}
      currentThreadId={parentPost?.id}
      onOpenPost={navigateToPost}
    >
      <PostScreenView {...postProps} threadReader={panel} />
    </ConversationFrame>
  );
}
