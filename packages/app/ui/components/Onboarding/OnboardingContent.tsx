import { PropsWithChildren } from 'react';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { YStack, styled } from 'tamagui';

export const ONBOARDING_MAX_WIDTH = 600;

// Short screens need scrolling as well as keyboard clearance. Keep the native
// header outside this container and let the controller track the focused field.
export function OnboardingKeyboardScrollView({ children }: PropsWithChildren) {
  const { left, right, bottom } = useSafeAreaInsets();
  return (
    <KeyboardAwareScrollView
      style={{
        flex: 1,
        alignSelf: 'center',
        width: '100%',
        maxWidth: ONBOARDING_MAX_WIDTH,
      }}
      contentContainerStyle={{
        paddingBottom: bottom + 24,
        paddingLeft: left,
        paddingRight: right,
      }}
      bottomOffset={24}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      {children}
    </KeyboardAwareScrollView>
  );
}

export const OnboardingTextBlock = styled(YStack, {
  padding: '$xl',
  gap: '$3xl',
});
