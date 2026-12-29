import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { beforeEach, expect, it, vi } from 'vitest';

import { setupReactTestEnvironment } from '../../test/sheetTestUtils';
import { ThreadDrawer } from './ThreadDrawer';
import { THREAD_PAGE_LIMIT } from './destinations';

const state = vi.hoisted(() => ({
  missing: [] as string[],
  page: vi.fn(),
  sync: vi.fn(),
}));

vi.mock('@tloncorp/api/client', () => ({
  isGroupChannelId: (id: string) => id.startsWith('chat/'),
}));
vi.mock('@tloncorp/shared/store', () => ({
  useChannelThreadStatus: () => ({ data: { missing: state.missing } }),
  useChannelThreadPage: state.page,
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
  return { renderer, button };
}

beforeEach(() => {
  vi.clearAllMocks();
  state.missing = [];
  state.page.mockImplementation((_: string, offset: number) => ({
    data: {
      hasMore: offset === 0,
      threads: offset
        ? [{ id: 'old', unreadCount: null }]
        : [
            { id: 'new', unreadCount: 3 },
            { id: 'reaction', unreadCount: 0 },
            { id: 'seen', unreadCount: null },
          ],
    },
  }));
});

it('pages the same channel and keeps both dismissal paths available', () => {
  const { renderer, button } = mount();
  const list = () => renderer.root.findByType('ThreadPane' as never).props;
  expect(list().unreadCounts).toEqual(
    new Map([
      ['new', 3],
      ['reaction', 0],
    ])
  );
  expect(renderer.root.findByType('Slide' as never).props.style.width).toBe(
    342
  );
  act(() => button('Next')!.props.onPress());
  expect(state.page).toHaveBeenLastCalledWith(
    group,
    THREAD_PAGE_LIMIT,
    THREAD_PAGE_LIMIT
  );
  expect(list().postIds).toEqual(['old']);
  expect(button('Next')).toBeUndefined();
  act(() => button('Previous')!.props.onPress());
  expect(list().postIds).toEqual(['new', 'reaction', 'seen']);
  act(() => button('Dismiss threads')!.props.onPress());
  act(() => button('Done')!.props.onPress());
  act(() => renderer.root.findByType('Modal' as never).props.onRequestClose());
  expect(close).toHaveBeenCalledTimes(3);
  act(() => renderer.unmount());
});

it('only fetches missing parents on request, in small batches, with retry', async () => {
  state.missing = ['a', 'b', 'c', 'd', 'e'];
  state.sync.mockRejectedValueOnce(new Error('Offline'));
  const { renderer, button } = mount();
  expect(state.sync).not.toHaveBeenCalled();
  await act(async () => button('Load older threads')!.props.onPress());
  expect(state.sync.mock.calls.map(([p]) => p.postId)).toEqual([
    'a',
    'b',
    'c',
    'd',
  ]);
  expect(state.sync).toHaveBeenCalledWith(
    expect.objectContaining({ channelId: group, trigger: 'missing_parent' })
  );
  expect(button('Try again')).toBeDefined();
  await act(async () => button('Try again')!.props.onPress());
  expect(button('Try again')).toBeUndefined();
  act(() => renderer.unmount());
});

it('does not attempt a direct message fetch without the original author', () => {
  state.missing = ['unknown'];
  const { renderer, button } = mount('~nec');
  expect(button('Load older threads')).toBeUndefined();
  expect(state.sync).not.toHaveBeenCalled();
  expect(renderer.root.findByType('ThreadPane' as never).props.channelId).toBe(
    '~nec'
  );
  act(() => renderer.unmount());
});
