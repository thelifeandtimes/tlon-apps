import { isGroupChannelId } from '@tloncorp/api/client';
import type * as db from '@tloncorp/shared/db';
import {
  syncThreadPosts,
  useChannelThreadStatus,
  useChannelThreadPages,
} from '@tloncorp/shared/store';
import { MODAL_ORIENTATIONS, Pressable, Text } from '@tloncorp/ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { SlideInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { XStack, YStack } from 'tamagui';

import { THREAD_PAGE_LIMIT, threadSections } from './destinations';
import { ThreadPane } from './ThreadPane';

const enter = SlideInRight.duration(210);

type Props = {
  channelId: string;
  hostUserId?: string | null;
  selectedId?: string;
  chatWidth: number;
  onPress: (post: db.Post) => void;
  onClose: () => void;
};

/** Mounted only on demand. Cover the right edge without resizing the
 * conversation, its composer or the inbox underneath. */
export function ThreadDrawer({
  channelId,
  hostUserId,
  selectedId,
  chatWidth,
  onPress,
  onClose,
}: Props) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { data: status } = useChannelThreadStatus(channelId);
  const {
    data,
    isError,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useChannelThreadPages(channelId, THREAD_PAGE_LIMIT);
  const sections = useMemo(() => threadSections(data?.pages ?? []), [data]);
  const history = useMissingThreads(channelId, status?.missing);
  const loadMore = () => {
    if (hasNextPage && !isFetchingNextPage && !isError) {
      void fetchNextPage({ cancelRefetch: false });
    }
  };
  const footer = isError ? (
    <DrawerButton
      label="Retry loading threads"
      onPress={() => void (hasNextPage ? fetchNextPage() : refetch())}
    />
  ) : !data || isFetchingNextPage || history.loading ? (
    <Text size="$label/m" padding="$l" color="$secondaryText">
      Loading threads…
    </Text>
  ) : history.failed ? (
    <DrawerButton label="Retry older threads" onPress={history.retry} />
  ) : null;
  const drawerWidth = Math.min(380, chatWidth, Math.max(280, width - 48));
  return (
    <Modal
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={MODAL_ORIENTATIONS}
      onRequestClose={onClose}
    >
      <YStack flex={1} backgroundColor="$mediaScrim" alignItems="flex-end">
        <Pressable
          position="absolute"
          inset={0}
          accessibilityRole="button"
          accessibilityLabel="Dismiss threads"
          onPress={onClose}
        />
        <Animated.View
          entering={enter}
          style={{ flex: 1, width: drawerWidth + insets.right }}
        >
          <YStack
            accessibilityViewIsModal
            onAccessibilityEscape={onClose}
            testID="ThreadDrawer"
            flex={1}
            backgroundColor="$background"
            paddingTop={insets.top}
            paddingRight={insets.right}
            paddingBottom={insets.bottom}
          >
            <XStack
              alignItems="center"
              paddingLeft="$l"
              borderBottomWidth={StyleSheet.hairlineWidth}
              borderColor="$border"
            >
              <Text
                accessibilityRole="header"
                size="$label/l"
                fontWeight="600"
                flex={1}
              >
                Threads
              </Text>
              <DrawerButton label="Done" onPress={onClose} />
            </XStack>
            <ThreadPane
              channelId={channelId}
              hostUserId={hostUserId}
              selectedId={selectedId}
              sections={sections}
              onPress={onPress}
              onEndReached={loadMore}
              onScrollBeginDrag={history.load}
              footer={footer}
            />
          </YStack>
        </Animated.View>
      </YStack>
    </Modal>
  );
}

// The unread index can reference a parent older than the local chat history.
// Hydrate a small batch on open, then another per scroll gesture. A write
// invalidates both queries, so never let new data start a fetch loop.
function useMissingThreads(channelId: string, missing?: string[]) {
  const attempted = useRef(new Set<string>());
  const inFlight = useRef(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);
  const load = useCallback(
    async (retry = false) => {
      // DM lookups also require the author's identity, absent from this index.
      if (!isGroupChannelId(channelId) || inFlight.current || !missing) return;
      const ids = retry
        ? failed.filter((id) => missing.includes(id)).slice(0, 4)
        : missing.filter((id) => !attempted.current.has(id)).slice(0, 4);
      if (!ids.length) return;
      inFlight.current = true;
      ids.forEach((id) => attempted.current.add(id));
      setLoading(true);
      const results = await Promise.allSettled(
        ids.map((postId) =>
          syncThreadPosts({
            channelId,
            postId,
            authorId: '',
            trigger: 'missing_parent',
          })
        )
      );
      const errors = ids.filter((_, i) => results[i].status === 'rejected');
      if (errors.length || retry) {
        setFailed((previous) => [
          ...previous.filter((id) => !ids.includes(id)),
          ...errors,
        ]);
      }
      inFlight.current = false;
      setLoading(false);
    },
    [channelId, missing, failed]
  );

  useEffect(() => {
    if (!attempted.current.size) void load();
  }, [load]);

  return {
    load: () => load(),
    loading,
    failed: failed.some((id) => missing?.includes(id)),
    retry: () => load(true),
  };
}

function DrawerButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      minHeight={48}
      paddingHorizontal="$l"
      justifyContent="center"
    >
      <Text size="$label/l" color="$positiveActionText">
        {label}
      </Text>
    </Pressable>
  );
}
