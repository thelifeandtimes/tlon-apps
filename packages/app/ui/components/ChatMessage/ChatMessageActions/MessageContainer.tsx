import * as db from '@tloncorp/shared/db';
import { useIsWindowNarrow } from '@tloncorp/ui';
import { useWindowDimensions } from 'react-native';
import { View } from 'tamagui';

import AuthorRow from '../../AuthorRow';
import { NotebookPostContent } from '../../NotebookPost/NotebookPostContent';
import { NotebookPostContentContainer } from '../../NotebookPost/shared';
import { PostModeration } from '../../PostModeration';
import { StaticChatMessage } from '../StaticChatMessage';

const MAX_MESSAGE_TO_SCREEN_RATIO = 0.3;
const MAX_MESSAGE_TO_SCREEN_RATIO_NOTE = 0.5;

export function MessageContainer({ post }: { post: db.Post }) {
  const { height: screenHeight } = useWindowDimensions();
  const isWindowNarrow = useIsWindowNarrow();

  return (
    <View
      width="100%"
      maxWidth={isWindowNarrow ? undefined : 400}
      {...(post.type === 'note'
        ? {
            maxHeight: screenHeight * MAX_MESSAGE_TO_SCREEN_RATIO_NOTE,
            backgroundColor: '$background',
          }
        : {
            maxHeight: screenHeight * MAX_MESSAGE_TO_SCREEN_RATIO,
            backgroundColor: isWindowNarrow
              ? '$background'
              : '$secondaryBackground',
          })}
      overflow="hidden"
      padding="$l"
      borderRadius="$l"
    >
      <PostModeration
        post={post}
        disableBypassBlockedContent
        disableBypassHiddenContent
      >
        {(m) => {
          switch (m) {
            case 'deleted':
              return <PostModeration.Deleted />;
            case 'blocked':
              return <PostModeration.Blocked />;
            case 'hidden':
              return <PostModeration.Hidden />;
            case 'ok': {
              return post.type === 'note' ? (
                <NotebookPostContentContainer size="$xs" padding="$xl">
                  <NotebookPostContent
                    post={post}
                    showAuthor={false}
                    showReplies
                  />
                </NotebookPostContentContainer>
              ) : (
                <>
                  <AuthorRow
                    author={post.author}
                    authorId={post.authorId}
                    sent={post.sentAt ?? 0}
                    type={post.type}
                    // roles={roles}
                  />
                  <StaticChatMessage post={post} hideSentAtTimestamp />
                </>
              );
            }
          }
        }}
      </PostModeration>
    </View>
  );
}
