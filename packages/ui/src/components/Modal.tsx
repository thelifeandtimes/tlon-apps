import { ComponentProps } from 'react';
import { Modal as RNModal, Platform } from 'react-native';
import { View } from 'tamagui';

import { Overlay } from './Overlay';
import { ZStack } from './ZStack';

// React Native defaults iPhone modals to portrait, even when the presenting
// window is landscape. Match the orientations in the app's Info.plist.
export const MODAL_ORIENTATIONS: ComponentProps<
  typeof RNModal
>['supportedOrientations'] =
  Platform.OS === 'ios' && Platform.isPad
    ? ['portrait', 'portrait-upside-down', 'landscape']
    : ['portrait', 'landscape'];

export function Modal(props: ComponentProps<typeof RNModal>) {
  const onDismiss = () => {
    if (props.onDismiss) {
      props.onDismiss();
    }
  };

  return (
    <RNModal
      transparent={true}
      supportedOrientations={MODAL_ORIENTATIONS}
      {...props}
    >
      <ZStack flex={1}>
        <Overlay onPress={onDismiss} />
        <View flex={1} position="absolute" inset={0} pointerEvents="box-none">
          {props.children}
        </View>
      </ZStack>
    </RNModal>
  );
}
