import * as store from '@tloncorp/shared/store';
import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { ScrollView, View, YStack, isWeb } from 'tamagui';

import { useCurrentUserId } from '../../../contexts/appDataContext';
import { triggerHaptic } from '../../../utils';
import { useCanWrite } from '../../../utils/channelUtils';
import { EmojiToolbar } from './EmojiToolbar';
import MessageActions from './MessageActions';
import { MessageContainer } from './MessageContainer';
import { ChatMessageActionsProps } from './types';
import { useActionBounds } from './useActionBounds';

interface LayoutStruct {
  x: number;
  y: number;
  height: number;
  width: number;
}

export function ChatMessageActions({
  post,
  postRef,
  postActionIds,
  onDismiss,
  width,
  height,
  onReply,
  onEdit,
  onViewReactions,
  onViewBotRun,
  onShowEmojiPicker,
}: ChatMessageActionsProps) {
  const currentUserId = useCurrentUserId();
  const channel = store.useChannel({ id: post.channelId });
  const canWrite = useCanWrite(channel.data, currentUserId);
  const { top, left, right, maxHeight } = useActionBounds();

  const [actionLayout, setActionLayout] = useState<LayoutStruct | null>(null);
  const [originalLayout, setOriginalLayout] = useState<LayoutStruct | null>(
    null
  );
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(0.3); // Start with a smaller scale
  const opacity = useSharedValue(0);

  function handleLayout(event: LayoutChangeEvent) {
    const { height, width, x, y } = event.nativeEvent.layout;
    setActionLayout({ x, y, height, width });
  }

  useEffect(() => {
    triggerHaptic('sheetOpen');
  }, []);

  useEffect(() => {
    // measure the original post
    if (!postRef || !postRef.current) {
      return;
    }
    postRef.current?.measure((_x, _y, width, height, pageX, pageY) => {
      translateX.value = pageX;
      translateY.value = pageY;
      setOriginalLayout({ x: pageX, y: pageY, width, height });
    });
  }, [postRef]);

  useEffect(() => {
    // when we have both measurements, animate
    if (actionLayout && originalLayout) {
      const centered =
        originalLayout.y + (originalLayout.height - actionLayout.height) / 2;
      const verticalPosition = Math.max(
        top,
        Math.min(centered, top + maxHeight - actionLayout.height)
      );

      const springConfig = {
        damping: 2000,
        stiffness: 1500,
        mass: 1,
      };
      translateY.value = withDelay(
        200,
        withSpring(verticalPosition, springConfig)
      );
      translateX.value = withDelay(150, withSpring(0, springConfig));
      scale.value = withDelay(200, withSpring(1, springConfig));
      opacity.value = withDelay(200, withSpring(1, springConfig));
    }
  }, [
    actionLayout,
    originalLayout,
    top,
    maxHeight,
    translateX,
    translateY,
    scale,
    opacity,
  ]);

  const animatedStyles = useAnimatedStyle(
    () => ({
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { scale: scale.value },
      ],
      opacity: opacity.value,
    }),
    [translateX, translateY, scale, opacity.value]
  );

  return (
    <Animated.View style={animatedStyles} pointerEvents="box-none">
      <View
        width={width}
        height={height}
        onLayout={handleLayout}
        paddingLeft={left}
        paddingRight={right}
        pointerEvents="box-none"
      >
        <ScrollView
          flexGrow={0}
          maxHeight={maxHeight}
          alignSelf="center"
          width="100%"
          maxWidth={isWeb ? undefined : 440}
        >
          <YStack gap="$xs" paddingHorizontal="$xl" pointerEvents="box-none">
            {canWrite && (
              <EmojiToolbar
                post={post}
                onDismiss={onDismiss}
                openExternalSheet={onShowEmojiPicker}
              />
            )}
            <MessageContainer post={post} />
            <MessageActions
              post={post}
              postActionIds={postActionIds}
              dismiss={onDismiss}
              onReply={onReply}
              onEdit={onEdit}
              onViewReactions={onViewReactions}
              onViewBotRun={onViewBotRun}
            />
          </YStack>
        </ScrollView>
      </View>
    </Animated.View>
  );
}
