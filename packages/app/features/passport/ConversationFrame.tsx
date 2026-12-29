import type * as db from '@tloncorp/shared/db';
import { MODAL_ORIENTATIONS, Pressable, Text } from '@tloncorp/ui';
import { type ReactNode, useCallback, useState } from 'react';
import { Keyboard, Modal, Platform, StyleSheet } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, XStack, YStack } from 'tamagui';

import { ChatPane } from './ChatPane';
import { ThreadDrawer } from './ThreadDrawer';
import { ThreadPane } from './ThreadPane';
import type { PassportPanel } from './usePassportPanel';
import { BookTitlePage } from './windowLayout';

export const DOCK_HEIGHT = 56;

export function CoverDock({
  channel,
  top,
  floating,
  onPick,
}: {
  channel: db.Channel;
  top: number;
  floating: boolean;
  onPick: () => void;
}) {
  return (
    <View
      height={DOCK_HEIGHT}
      backgroundColor="$background"
      borderBottomWidth={StyleSheet.hairlineWidth}
      borderColor="$border"
      {...(floating
        ? ({ position: 'absolute', left: 0, right: 0, top, zIndex: 2 } as const)
        : {})}
    >
      <ChatPane channel={channel} presentation="strip" onPick={onPick} />
    </View>
  );
}

type Props = {
  panel: PassportPanel;
  channel: db.Channel;
  hostUserId?: string | null;
  threadPage?: string[];
  currentThreadId?: string;
  onOpenPost: (post: db.Post) => void;
  topInset: number;
  bottomInset: number;
  children: ReactNode;
};

/** The navigator, message list, composer and their providers stay in place.
 * Only their sibling is added, hidden or moved to a compact sheet. */
export function ConversationFrame({
  panel,
  channel,
  hostUserId,
  threadPage,
  currentThreadId,
  onOpenPost,
  topInset,
  bottomInset,
  children,
}: Props) {
  const insets = useSafeAreaInsets();
  const { mode, side, showSheet, closeSheet } = panel;
  const threads = mode === 'passportThreads';
  const dock = mode === 'passportDock' && !showSheet;
  // Folding swaps the picker and list between different native parents.
  // Keep the filter here, scoped to this chat and never persisted.
  const [query, setQuery] = useState('');
  if (query && mode !== 'passportInbox' && !showSheet) setQuery('');
  const dismissPicker = useCallback(() => {
    setQuery('');
    closeSheet();
  }, [closeSheet]);

  const openThread = useCallback(
    (post: db.Post) => {
      Keyboard.dismiss();
      closeSheet();
      if (post.id !== currentThreadId) onOpenPost(post);
    },
    [onOpenPost, closeSheet, currentThreadId]
  );

  // Keep the same native parent even in Standard. A pinned tab can have
  // an unsaved edit when the user changes layouts from Settings.
  if (Platform.OS === 'web') return children;

  const content = threads ? (
    <ThreadPane
      postIds={threadPage ?? []}
      selectedId={currentThreadId}
      canReply={panel.canReply}
      channelId={channel.id}
      hostUserId={hostUserId}
      onPress={openThread}
    />
  ) : (
    <ChatPane
      channel={channel}
      presentation={showSheet ? 'picker' : dock ? 'rail' : 'list'}
      bookPageWidth={panel.gap ? panel.side : undefined}
      query={query}
      onChangeQuery={setQuery}
      onPick={dismissPicker}
    />
  );
  return (
    <XStack
      flex={1}
      backgroundColor="$background"
      paddingLeft={panel.left}
      paddingRight={panel.right}
      flexDirection={threads ? 'row-reverse' : 'row'}
      gap={panel.gap}
    >
      {side > 0 && (
        <View
          testID="PassportSide"
          width={side}
          paddingTop={topInset}
          paddingBottom={Math.max(insets.bottom, bottomInset)}
          backgroundColor="$background"
          borderColor="$border"
          borderLeftWidth={threads ? StyleSheet.hairlineWidth : 0}
          borderRightWidth={threads ? 0 : StyleSheet.hairlineWidth}
        >
          <KeyboardAvoidingView
            behavior="padding"
            automaticOffset
            style={{ flex: 1 }}
          >
            {content}
          </KeyboardAvoidingView>
        </View>
      )}
      <View flex={1} minWidth={0}>
        <BookTitlePage.Provider value={threads ? 'left' : 'right'}>
          {children}
        </BookTitlePage.Provider>
      </View>
      {showSheet && mode === 'passportSplit' ? (
        <ThreadDrawer
          key={channel.id}
          channelId={channel.id}
          chatWidth={panel.chatWidth}
          hostUserId={hostUserId}
          selectedId={currentThreadId}
          onPress={openThread}
          onClose={closeSheet}
        />
      ) : (
        showSheet && (
          <Modal
            supportedOrientations={MODAL_ORIENTATIONS}
            transparent
            visible
            animationType="fade"
            onRequestClose={dismissPicker}
            statusBarTranslucent
          >
            <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
              <YStack
                flex={1}
                justifyContent="flex-end"
                backgroundColor="$mediaScrim"
                paddingTop={insets.top + (panel.keyboardVisible ? 0 : 12)}
                paddingLeft={insets.left}
                paddingRight={insets.right}
              >
                <Pressable
                  position="absolute"
                  inset={0}
                  onPress={dismissPicker}
                  accessibilityLabel="Dismiss"
                  accessibilityRole="button"
                />
                <YStack
                  accessibilityViewIsModal
                  testID="PassportSheet"
                  alignSelf="center"
                  width="100%"
                  maxWidth={520}
                  height={panel.keyboardVisible ? '100%' : '86%'}
                  backgroundColor="$background"
                  borderTopLeftRadius="$2xl"
                  borderTopRightRadius="$2xl"
                  paddingHorizontal="$m"
                  paddingBottom={panel.keyboardVisible ? 0 : insets.bottom}
                >
                  {threads && (
                    <XStack
                      alignItems="center"
                      justifyContent="space-between"
                      paddingLeft="$m"
                      paddingTop="$s"
                    >
                      <Text
                        accessibilityRole="header"
                        size="$label/l"
                        fontWeight="600"
                        flex={1}
                        numberOfLines={1}
                      >
                        Threads
                      </Text>
                      <Pressable
                        minHeight={48}
                        justifyContent="center"
                        paddingHorizontal="$m"
                        accessibilityRole="button"
                        onPress={closeSheet}
                      >
                        <Text size="$label/l" color="$positiveActionText">
                          Done
                        </Text>
                      </Pressable>
                    </XStack>
                  )}
                  {content}
                </YStack>
              </YStack>
            </KeyboardAvoidingView>
          </Modal>
        )
      )}
    </XStack>
  );
}
