import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { afterEach, expect, test, vi } from 'vitest';

import useIsWindowNarrow, { CompactLayoutContext } from './useIsWindowNarrow';

const windowSize = vi.hoisted(() => ({ width: 832 }));
vi.mock('tamagui', () => ({ useWindowDimensions: () => windowSize }));

afterEach(() => {
  vi.unstubAllGlobals();
  windowSize.width = 832;
});

test('uses phone controls within a compact pane without changing the surrounding window', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const modes: Record<string, boolean> = {};
  function Probe({ id }: { id: string }) {
    modes[id] = useIsWindowNarrow();
    return null;
  }
  function view(compact: boolean) {
    return (
      <>
        <Probe id="outside" />
        <CompactLayoutContext.Provider value={compact}>
          <Probe id="inside" />
        </CompactLayoutContext.Provider>
      </>
    );
  }
  let renderer!: ReactTestRenderer;
  act(() => {
    renderer = create(view(true));
  });
  expect(modes).toEqual({ outside: false, inside: true });
  act(() => renderer.update(view(false)));
  expect(modes).toEqual({ outside: false, inside: false });
  windowSize.width = 440;
  act(() => renderer.update(view(false)));
  expect(modes).toEqual({ outside: true, inside: true });
  act(() => renderer.unmount());
});
