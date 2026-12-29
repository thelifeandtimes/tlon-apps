import { useIsFocused, useRoute } from '@react-navigation/native';
import * as db from '@tloncorp/shared/db';
import * as store from '@tloncorp/shared/store';
import { useCallback, useMemo } from 'react';
import { FlatList } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from 'tamagui';

import { useGroupActions } from '../../hooks/useGroupActions';
import { useScrollToTabTop } from '../../hooks/useScrollToTabTop';
import { useSyncStatus } from '../../hooks/useSyncStatus';
import { useFloatingHeaderHeight } from '../../navigation/useFloatingHeaderHeight';
import { useRootNavigation } from '../../navigation/utils';
import { ActivityScreenView, View } from '../../ui';
import { useScreenScrollProps } from '../../ui/components/useScreenScrollProps';

export function ActivityScreen() {
  const theme = useTheme();
  const isFocused = useIsFocused();
  // The default Split pane is a preview. Only opening Activity explicitly
  // should advance the seen marker and clear its badge.
  const preview = useRoute().name === 'ChatList';
  const scrollRef = useScrollToTabTop<FlatList>();
  const { performGroupAction } = useGroupActions();
  const { navigation, navigateToChannel, navigateToPost } = useRootNavigation();
  const { subtitle: syncSubtitle, loadingSubtitle: syncLoadingSubtitle } =
    useSyncStatus();
  // Shares the root stack's native header with the other tabs, so it installs
  // the header's scroll-edge options itself. The bucket tabs sit above the
  // list and must not fall under the floating header, so the clearance is
  // layout on this column rather than a scroll inset on the list.
  useScreenScrollProps();
  const headerClearance = useFloatingHeaderHeight();
  const { left, right } = useSafeAreaInsets();

  const allFetcher = store.useInfiniteBucketedActivity('all');
  const mentionsFetcher = store.useInfiniteBucketedActivity('mentions');
  const repliesFetcher = store.useInfiniteBucketedActivity('replies');
  const bucketedActivity = useMemo(() => {
    return {
      all: allFetcher,
      replies: repliesFetcher,
      mentions: mentionsFetcher,
    };
  }, [allFetcher, mentionsFetcher, repliesFetcher]);

  const isLoading = useMemo(() => {
    // if still loading the initial activity data, show loading
    return allFetcher.isFetching && !allFetcher.activity.length;
  }, [allFetcher.isFetching, allFetcher.activity.length]);

  const loadingSubtitle = useMemo(() => {
    if (isLoading) {
      return 'Loading...';
    }
    return syncLoadingSubtitle;
  }, [isLoading, syncLoadingSubtitle]);

  const handleRefreshActivity = useCallback(async () => {
    return store.resetActivity();
  }, []);

  const handleGoToChannel = useCallback(
    (channel: db.Channel, selectedPostId?: string) => {
      navigateToChannel(channel, selectedPostId);
    },
    [navigateToChannel]
  );

  // TODO: if diary or gallery, figure out a way to pop open the comment
  // sheet
  const handleGoToThread = useCallback(
    (post: db.Post) => {
      // TODO: we have no way to route to specific thread message rn
      navigateToPost(post);
    },
    [navigateToPost]
  );

  const handleGoToGroup = useCallback(
    (group: db.Group) => {
      store.markGroupRead(group.id);
      navigation.navigate('GroupSettings', {
        state: {
          routes: [{ name: 'GroupMembers', params: { groupId: group.id } }],
          index: 0,
        },
      });
    },
    [navigation]
  );

  const handleGoToUserProfile = useCallback(
    (userId: string) => {
      navigation.navigate('UserProfile', { userId });
    },
    [navigation]
  );

  const handleNavigateToContacts = useCallback(() => {
    navigation.navigate('Contacts', undefined, { pop: true });
  }, [navigation]);

  const handleInviteFriends = useCallback(() => {
    navigation.navigate('InviteSystemContacts');
  }, [navigation]);

  return (
    <View
      backgroundColor={theme.background?.val}
      flex={1}
      paddingTop={headerClearance}
      paddingLeft={left}
      paddingRight={right}
    >
      <View flex={1} width="100%" maxWidth={600} marginHorizontal="auto">
        <ActivityScreenView
          bucketFetchers={bucketedActivity}
          isFocused={isFocused && !preview}
          goToChannel={handleGoToChannel}
          goToThread={handleGoToThread}
          goToGroup={handleGoToGroup}
          goToUserProfile={handleGoToUserProfile}
          refresh={handleRefreshActivity}
          onGroupAction={performGroupAction}
          subtitle={syncSubtitle}
          loadingSubtitle={loadingSubtitle}
          onNavigateToContacts={handleNavigateToContacts}
          onInviteFriends={handleInviteFriends}
          scrollRef={scrollRef}
        />
      </View>
    </View>
  );
}
