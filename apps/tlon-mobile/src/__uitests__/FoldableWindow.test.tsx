import { expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useWindowLayout } from '@tloncorp/app/features/passport/windowLayout';
import { useVerticalBarEdgeIOS } from 'expo-status-bar';
import { useState } from 'react';
import { Dimensions, Text, TextInput, useWindowDimensions } from 'react-native';
import { useReservedRegions } from 'react-native-reserved-regions';

import { FoldableWindow } from '../components/FoldableWindow';

jest.mock('react-native-reserved-regions', () => ({
  ReservedRegionsProvider: require('react-native').View,
  useReservedRegions: jest.fn(),
}));
jest.mock('expo-status-bar', () => ({ useVerticalBarEdgeIOS: jest.fn() }));

function Editor() {
  const { width } = useWindowDimensions();
  const { fold, verticalBar } = useWindowLayout();
  const [text, setText] = useState('');
  return (
    <>
      <Text>{fold?.left === width / 2 ? 'Book' : 'Flat'}</Text>
      <Text>{verticalBar ? 'Side tabs' : 'Bottom tabs'}</Text>
      <TextInput testID="Draft" value={text} onChangeText={setText} />
    </>
  );
}

it('keeps the editing surface mounted across fold and rail events', () => {
  jest.mocked(useReservedRegions).mockReturnValue([]);
  jest.mocked(useVerticalBarEdgeIOS).mockReturnValue(null);
  const window = () => (
    <FoldableWindow>
      <Editor />
    </FoldableWindow>
  );
  const { rerender } = render(window());
  fireEvent.changeText(screen.getByTestId('Draft'), 'Saturday');

  const { width, height } = Dimensions.get('window');
  jest.mocked(useReservedRegions).mockReturnValue([
    {
      kind: 'division',
      frame: { x: width / 2, y: 0, width: 0, height },
      occludesContent: false,
    },
  ]);
  jest.mocked(useVerticalBarEdgeIOS).mockReturnValue('trailing');
  rerender(window());
  expect(screen.getByText('Book')).toBeTruthy();
  expect(screen.getByText('Side tabs')).toBeTruthy();
  expect(screen.getByDisplayValue('Saturday')).toBeTruthy();

  jest.mocked(useReservedRegions).mockReturnValue([]);
  jest.mocked(useVerticalBarEdgeIOS).mockReturnValue(null);
  rerender(window());
  expect(screen.getByText('Flat')).toBeTruthy();
  expect(screen.getByText('Bottom tabs')).toBeTruthy();
  expect(screen.getByDisplayValue('Saturday')).toBeTruthy();
});
