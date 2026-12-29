import { useIsFocused } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AnalyticsEvent,
  isChatChannel,
  configurationFromChannel,
  trackEvent,
} from '@tloncorp/shared';
import * as db from '@tloncorp/shared/db';
import * as store from '@tloncorp/shared/store';
import { useCallback, useEffect } from 'react';
import { isWeb } from 'tamagui';

import { useChannelNavigation } from '../../hooks/useChannelNavigation';
import { useChatSettingsNavigation } from '../../hooks/useChatSettingsNavigation';
import { useGroupActions } from '../../hooks/useGroupActions';
import type { RootStackParamList } from '../../navigation/types';
import { useNavigation, useRootNavigation } from '../../navigation/utils';
import {
  AttachmentProvider,
  ChatOptionsProvider,
  PostScreenView,
  useCurrentUserId,
} from '../../ui';
import { ThreadReader } from '../passport/ThreadReader';
import { usePassportMode } from '../passport/usePassportLayout';
import { useSplitEditor } from '../passport/splitContext';
import { ThreadAttachments } from '../passport/ThreadAttachments';
import { readerThreadPage } from '../passport/destinations';

type Props = NativeStackScreenProps<RootStackParamList, 'Post'>;

export default function PostScreen(props: Props) {
  const { postId, channelId, authorId, selectedPostId } = props.route.params;
  const chatOptionsNavProps = useChatSettingsNavigation();
  const canUpload = store.useCanUpload();
  const { data: post, isLoading } = store.usePostWithThreadUnreads({
    id: postId,
  });

  useEffect(() => {
    // if we don't already have the post in the DB, make sure we sync it
    if (!post && !isLoading) {
      store
        .syncThreadPosts({
          postId,
          authorId,
          channelId,
          trigger: 'missing_parent',
        })
        .catch(() => {
          // The fetch records its outcome even when the parent never reaches the DB.
        });
    }
  }, [post, isLoading, postId, authorId, channelId]);

  // A push or Activity event can enter a thread without going through
  // a conversation page. Split reads its siblings by channel.
  const split = usePassportMode() === 'passportSplit';
  const threadPage = isWeb
    ? undefined
    : (readerThreadPage(props.route.params.threadPage, postId) ??
      (split && post?.type === 'chat' ? [postId] : undefined));
  const content = post && (
    <PostScreenContent
      post={post}
      threadPage={threadPage}
      channelId={channelId}
      authorId={authorId}
      selectedPostId={selectedPostId}
    />
  );
  return (
    <ChatOptionsProvider
      initialChat={{ type: 'channel', id: channelId }}
      {...chatOptionsNavProps}
    >
      {threadPage ? (
        <ThreadAttachments channelId={channelId} postId={postId}>
          {content}
        </ThreadAttachments>
      ) : (
        <AttachmentProvider
          key={postId}
          canUpload={canUpload}
          uploadAsset={store.uploadAsset}
        >
          {content}
        </AttachmentProvider>
      )}
    </ChatOptionsProvider>
  );
}

function PostScreenContent({
  post,
  threadPage,
  channelId,
  selectedPostId,
}: {
  post: db.Post;
  threadPage?: string[];
  authorId: string;
  channelId: string;
  selectedPostId?: string | null;
}) {
  const postId = post.id;
  const navigation = useNavigation();
  const { group, channel, negotiationStatus, editingPost, setEditingPost } =
    store.useChannelContext({
      channelId: channelId,
      draftKey: store.draftKeyFor.thread({
        parentPostId: postId,
      }),
    });
  const focused = useIsFocused();
  useSplitEditor(focused && !!editingPost);

  const {
    navigateToImage,
    navigateToContextLensRuns,
    navigateToContextLensRun,
  } = useChannelNavigation({
    channelId: channelId,
  });

  const currentUserId = useCurrentUserId();
  const channelType = channel?.type;
  const { data: showDeleteMarkers = false } = store.useShowDeleteMarkers();
  const shouldHideDeletedPost = Boolean(
    post.isDeleted &&
    channel &&
    configurationFromChannel(channel).includeDeletedPosts &&
    !showDeleteMarkers
  );

  useEffect(() => {
    if (!channelType) return;
    trackEvent(AnalyticsEvent.PostOpened, { type: channelType });
  }, [channelType, postId]);

  useEffect(() => {
    if (shouldHideDeletedPost) {
      navigation.goBack();
    }
  }, [navigation, shouldHideDeletedPost]);

  const handleDeletePost = useCallback(
    async (post: db.Post) => {
      if (!channel) {
        throw new Error('Tried to delete message before channel loaded');
      }
      await store.deleteFailedPost({
        post,
      });
    },
    [channel]
  );

  const handleRetrySend = useCallback(
    async (post: db.Post) => {
      if (!channel) {
        throw new Error('Tried to retry send before channel loaded');
      }
      await store.retrySendPost({
        isWeb,
        channel,
        post,
      });
    },
    [channel]
  );

  const handleGoToUserProfile = useCallback(
    (userId: string) => {
      navigation.navigate('UserProfile', { userId });
    },
    [navigation]
  );

  const { performGroupAction } = useGroupActions();

  const handleGoToDm = useCallback(
    async (participants: string[]) => {
      const dmChannel = await store.upsertDmChannel({
        participants,
      });
      navigation.navigate('DM', { channelId: dmChannel.id });
    },
    [navigation]
  );

  const { navigateBackFromPost } = useRootNavigation();
  const handleGoBack = useCallback(() => {
    if (!channel) {
      navigation.goBack();
      return;
    }
    // This allows us to navigate to the channel and highlight the message in the scroller
    // OR navigate back to Activity if we came from there
    navigateBackFromPost(channel!, postId);
  }, [channel, postId, navigation, navigateBackFromPost]);

  if (!currentUserId || !channel || !post || shouldHideDeletedPost) return null;

  const viewProps = {
    handleGoToUserProfile,
    parentPost: post,
    channel,
    goBack: handleGoBack,
    group,
    handleGoToImage: navigateToImage,
    onPressDelete: handleDeletePost,
    onPressRetry: handleRetrySend,
    onGroupAction: performGroupAction,
    goToDm: handleGoToDm,
    goToContextLensRuns: navigateToContextLensRuns,
    goToContextLensRun: navigateToContextLensRun,
    negotiationMatch: negotiationStatus.matchedOrPending,
    selectedPostId,
    // All posts in a carousel share the same edit.
    editingPost,
    setEditingPost,
  };
  return threadPage && isChatChannel(channel) ? (
    <ThreadReader {...viewProps} threadPage={threadPage} />
  ) : (
    <PostScreenView {...viewProps} />
  );
}
