import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { expect, test, vi } from 'vitest';

import { usePostsByIds } from './dbHooks';

test('a new ID keeps available thread rows while summaries wait for every post', () => {
  const client = new QueryClient({
    defaultOptions: { queries: { enabled: false } },
  });
  const key = (id: string) => ['post', id, 'byId'];
  client.setQueryData(key('read'), { id: 'read' });
  client.setQueryData(key('hidden'), null);
  function Posts() {
    const ids = ['new', 'hidden', 'read'];
    const thread = usePostsByIds(ids, { partial: true });
    const summary = usePostsByIds(ids);
    return React.createElement('output', { thread, summary });
  }

  let tree: ReactTestRenderer | undefined;
  const inspect = () => tree!.root.findByType('output').props;
  const render = () =>
    React.createElement(
      QueryClientProvider,
      { client },
      React.createElement(Posts)
    );
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  try {
    act(() => {
      tree = create(render());
    });
    expect(inspect().thread).toEqual({
      data: [{ id: 'read' }],
      isPending: true,
      isError: false,
    });
    expect(inspect().summary.data).toBeUndefined();
    act(() => {
      client.setQueryData(key('new'), { id: 'new' });
      tree!.update(render());
    });
    expect(inspect().thread).toEqual({
      data: [{ id: 'new' }, { id: 'read' }],
      isPending: false,
      isError: false,
    });
    expect(inspect().summary.data).toEqual(inspect().thread.data);
  } finally {
    act(() => tree?.unmount());
    client.clear();
    vi.unstubAllGlobals();
  }
});
