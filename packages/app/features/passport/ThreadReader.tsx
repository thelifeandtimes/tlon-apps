import { useIsFocused } from '@react-navigation/native';
import type * as db from '@tloncorp/shared/db';
import { type ComponentProps, useCallback } from 'react';

import { useFloatingHeaderHeight } from '../../navigation/useFloatingHeaderHeight';
import { useNavigateToPost } from '../../navigation/utils';
import { PostScreenView } from '../../ui/components/PostScreenView';
import { useCurrentUserId } from '../../ui/contexts/appDataContext';
import { useCanRead, useCanWrite } from '../../ui/utils/channelUtils';
import { ConversationFrame } from './ConversationFrame';
import { usePassportPanel } from './usePassportPanel';

// A sibling discussion reuses the Post route. The usual keyed PostScreen
// owns the reply draft and attachments, and Back returns to the channel.
export function ThreadReader({
  threadPage,
  ...postProps
}: ComponentProps<typeof PostScreenView> & { threadPage: string[] }) {
  const { channel, group, parentPost, negotiationMatch } = postProps;
  const inView = useIsFocused();
  const currentUserId = useCurrentUserId();
  const canWrite = useCanWrite(channel, currentUserId);
  const canRead = useCanRead(channel, currentUserId);
  const topInset = useFloatingHeaderHeight();
  const panel = usePassportPanel({
    enabled: Boolean(
      canRead &&
      (!channel.groupId || group) &&
      negotiationMatch &&
      !channel.isDmInvite
    ),
    inView,
    editing: !!postProps.editingPost,
    threads: canWrite ? 'reply' : 'read',
    threadOnly: true,
  });
  const navigateToPost = useNavigateToPost();
  const openThread = useCallback(
    (post: db.Post) =>
      navigateToPost(post, {
        threadPage: panel.threadAction ? [post.id] : threadPage,
      }),
    [navigateToPost, threadPage, panel.threadAction]
  );

  return (
    <ConversationFrame
      panel={panel}
      channel={channel}
      hostUserId={group?.hostUserId}
      threadPage={threadPage}
      currentThreadId={parentPost?.id}
      onOpenPost={openThread}
      topInset={topInset}
      bottomInset={0}
    >
      <PostScreenView {...postProps} threadReader={panel} />
    </ConversationFrame>
  );
}
