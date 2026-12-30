import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { beforeEach, expect, it, vi } from 'vitest';

import { setupReactTestEnvironment } from '../../test/sheetTestUtils';
import { ThreadDrawer } from './ThreadDrawer';
import { THREAD_PAGE_LIMIT } from './destinations';

const state = vi.hoisted(() => ({
  missing: [] as string[],
  page: vi.fn(),
  fetch: vi.fn(),
  sync: vi.fn(),
}));

vi.mock('@tloncorp/api/client', () => ({
  isGroupChannelId: (id: string) => id.startsWith('chat/'),
}));
vi.mock('@tloncorp/shared/store', () => ({
  useChannelThreadStatus: () => ({ data: { missing: state.missing } }),
  useChannelThreadPages: state.page,
  syncThreadPosts: state.sync,
}));
vi.mock('react-native', () => ({
  Modal: 'Modal',
  useWindowDimensions: () => ({ width: 824 }),
  StyleSheet: { hairlineWidth: 1 },
}));
vi.mock('react-native-reanimated', () => ({
  default: { View: 'Slide' },
  SlideInRight: { duration: () => undefined },
}));
vi.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 24, right: 12, bottom: 24 }),
}));
vi.mock('tamagui', () => ({ XStack: 'Row', YStack: 'Column' }));
vi.mock('@tloncorp/ui', () => ({
  MODAL_ORIENTATIONS: [],
  Pressable: 'Button',
  Text: 'Text',
}));
vi.mock('./ThreadPane', () => ({ ThreadPane: 'ThreadPane' }));

setupReactTestEnvironment();

const group = 'chat/~zod/room';
const close = vi.fn();

function mount(channelId = group) {
  let renderer!: ReactTestRenderer;
  act(() => {
    renderer = create(
      <ThreadDrawer
        channelId={channelId}
        chatWidth={330}
        onPress={vi.fn()}
        onClose={close}
      />
    );
  });
  const button = (label: string) =>
    renderer.root
      .findAllByType('Button' as never)
      .find(
        (b) =>
          b.props.children?.props?.children === label ||
          b.props.accessibilityLabel === label
      );
  const pane = () => renderer.root.findByType('ThreadPane' as never).props;
  return { renderer, button, pane };
}

beforeEach(() => {
  vi.clearAllMocks();
  state.missing = [];
  state.page.mockReturnValue({
    data: {
      pages: [
        {
          threads: [
            { id: 'new', unreadCount: 3 },
            { id: 'seen', unreadCount: null },
          ],
        },
      ],
    },
    hasNextPage: true,
    fetchNextPage: state.fetch,
  });
});

it('loads the next page near the end and preserves both dismissal paths', () => {
  const { renderer, button, pane } = mount();
  expect(state.page).toHaveBeenCalledWith(group, THREAD_PAGE_LIMIT);
  expect(pane().sections.map((s: { title: string }) => s.title)).toEqual([
    'Unread threads',
    'Past threads',
  ]);
  expect(renderer.root.findByType('Slide' as never).props.style.width).toBe(
    342
  );
  expect(state.fetch).not.toHaveBeenCalled();
  act(() => pane().onEndReached());
  expect(state.fetch).toHaveBeenCalledWith({ cancelRefetch: false });
  expect(button('Next')).toBeUndefined();
  act(() => button('Dismiss threads')!.props.onPress());
  act(() => button('Done')!.props.onPress());
  act(() => renderer.root.findByType('Modal' as never).props.onRequestClose());
  expect(close).toHaveBeenCalledTimes(3);
  act(() => renderer.unmount());
});

it.each([
  { isFetchingNextPage: true },
  { hasNextPage: false },
  { isError: true },
])('ignores redundant end events with %o', (flags) => {
  state.page.mockReturnValue({
    hasNextPage: true,
    fetchNextPage: state.fetch,
    ...flags,
  });
  const { renderer, pane } = mount();
  act(() => pane().onEndReached());
  expect(state.fetch).not.toHaveBeenCalled();
  act(() => renderer.unmount());
});

it('hydrates missing parents in small batches, never repeats a pending request and retries failures', async () => {
  state.missing = ['a', 'b', 'c', 'd', 'e'];
  state.sync.mockRejectedValueOnce(new Error('Offline'));
  const { renderer, pane, button } = mount();
  expect(button('Load older threads')).toBeUndefined();
  expect(state.sync.mock.calls.map(([p]) => p.postId)).toEqual([
    'a',
    'b',
    'c',
    'd',
  ]);
  expect(state.sync).toHaveBeenCalledWith(
    expect.objectContaining({ channelId: group, trigger: 'missing_parent' })
  );
  await act(async () => pane().onScrollBeginDrag());
  expect(state.sync).toHaveBeenCalledTimes(4);
  await act(async () => pane().onScrollBeginDrag());
  expect(state.sync.mock.calls.at(-1)?.[0].postId).toBe('e');
  expect(pane().footer.props.label).toBe('Retry older threads');
  await act(async () => pane().footer.props.onPress());
  expect(state.sync.mock.calls.map(([p]) => p.postId)).toEqual([
    'a',
    'b',
    'c',
    'd',
    'e',
    'a',
  ]);
  expect(pane().footer).toBeNull();
  act(() => renderer.unmount());
});

it('does not attempt a direct message fetch without the original author', () => {
  state.missing = ['unknown'];
  const { renderer, pane } = mount('~nec');
  act(() => {
    void pane().onScrollBeginDrag();
  });
  expect(state.sync).not.toHaveBeenCalled();
  expect(pane().channelId).toBe('~nec');
  act(() => renderer.unmount());
});
