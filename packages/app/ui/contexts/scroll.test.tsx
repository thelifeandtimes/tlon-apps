import { useEffect, useRef } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { expect, it, vi } from 'vitest';

import { setupReactTestEnvironment } from '../../test/sheetTestUtils';
import { useScrollDirectionTracker } from './scroll';

const display = vi.hoisted(() => ({ height: 780 }));
vi.mock('react-native', () => ({ useWindowDimensions: () => display }));
vi.mock('react-native-reanimated', () => ({
  useSharedValue: (value: unknown) => useRef({ value }).current,
  useAnimatedScrollHandler: (handler: unknown) => handler,
  runOnJS: (fn: unknown) => fn,
  clamp: (n: number, min: number, max: number) =>
    Math.max(min, Math.min(max, n)),
}));

setupReactTestEnvironment();

it('measures distance from the bottom against the current window after a fold', () => {
  let tracker!: ReturnType<typeof useScrollDirectionTracker>;
  function Reader() {
    const current = useScrollDirectionTracker();
    useEffect(() => {
      tracker = current;
    }, [current]);
    return null;
  }
  let tree!: ReactTestRenderer;
  const scroll = () =>
    act(() =>
      tracker.onScroll({
        contentOffset: { y: 560 },
        contentSize: { height: 2000 },
        layoutMeasurement: { height: display.height - 128 },
      } as never)
    );
  act(() => {
    tree = create(<Reader />);
  });
  scroll();
  expect(tracker.isAtBottom).toBe(true);
  display.height = 420;
  act(() => tree.update(<Reader />));
  scroll();
  expect(tracker.isAtBottom).toBe(false);
  display.height = 780;
  act(() => tree.update(<Reader />));
  scroll();
  expect(tracker.isAtBottom).toBe(true);
  act(() => tree.unmount());
});
