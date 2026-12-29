import { createRef, useImperativeHandle } from 'react';
import { act, create } from 'react-test-renderer';
import { describe, expect, it, vi } from 'vitest';

import { useRootNavigation } from './utils';

vi.hoisted(() => {
  vi.stubGlobal('__DEV__', false);
});
const navigate = vi.hoisted(() => vi.fn());

// Signed out, the api client has no node, so reading the current user throws.
vi.mock('@tloncorp/api/client', async () => ({
  ...(await vi.importActual<object>('@tloncorp/api/client')),
  getCurrentUserId: () => {
    throw new Error('Client not initialized');
  },
}));
// As on native, where there's no current user until sign-in.
vi.mock('../hooks/useCurrentUser', () => ({
  useCurrentUserId: () => {
    throw new Error('Missing user id');
  },
}));
vi.mock('@react-navigation/native', async () => ({
  ...(await vi.importActual<object>('@react-navigation/core')),
  useNavigation: () => ({
    navigate,
    dispatch: vi.fn(),
    getState: () => ({ type: 'stack' }),
    getParent: () => undefined,
  }),
}));
vi.mock('@tloncorp/shared', () => ({
  createDevLogger: () => ({ log: vi.fn() }),
}));
vi.mock('@tloncorp/shared/db', () => ({}));
vi.mock('@tloncorp/shared/store', () => ({
  useOwnBotResolver: () => () => null,
}));
vi.mock('../utils/botSettings', () => ({}));
vi.mock('@tloncorp/ui', () => ({
  useGlobalSearch: () => ({ lastOpenTab: 'Home' }),
  useIsWindowNarrow: () => true,
}));

function Probe() {
  useRootNavigation();
  return null;
}

describe('useRootNavigation', () => {
  it('keeps the thread index on sibling hops and omits it on ordinary navigation', () => {
    const navigation = createRef<ReturnType<typeof useRootNavigation>>();
    function ThreadProbe() {
      const actions = useRootNavigation();
      useImperativeHandle(navigation, () => actions);
      return null;
    }
    let renderer!: ReturnType<typeof create>;
    act(() => {
      renderer = create(<ThreadProbe />);
    });
    const openThread = navigation.current!.navigateToPost;
    const post = { id: 'first', authorId: '~nec', channelId: '~nec' };
    const threadPage = ['first', 'second'];
    openThread(post, { threadPage });
    openThread({ ...post, id: 'second' }, { threadPage });
    expect(navigate).toHaveBeenLastCalledWith(
      'Post',
      expect.objectContaining({ postId: 'second', threadPage }),
      { pop: true }
    );
    openThread(post);
    expect(navigate.mock.lastCall?.[1]).not.toHaveProperty('threadPage');
    act(() => renderer.unmount());
  });

  // BranchProvider mounts these helpers before sign-in.
  it('mounts while signed out', () => {
    expect(() => {
      act(() => {
        create(<Probe />);
      });
    }).not.toThrow();
  });
});
