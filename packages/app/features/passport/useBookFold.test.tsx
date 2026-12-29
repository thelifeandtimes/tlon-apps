import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { expect, it, vi } from 'vitest';

import { setupReactTestEnvironment } from '../../test/sheetTestUtils';
import type { BookFold } from './layout';
import { useBookFold } from './useBookFold';

const native = vi.hoisted(() => ({
  observe: vi.fn(),
  remove: vi.fn(),
  event: vi.fn(),
}));
vi.mock('react-native', () => ({
  Platform: { OS: 'android' },
  DeviceEventEmitter: {
    addListener: (name: string, notify: (fold: BookFold | null) => void) => {
      expect(name).toBe('tlonBookFold');
      native.event.mockImplementation(notify);
      return { remove: native.remove };
    },
  },
  NativeModules: { TlonBookFold: { setObserving: native.observe } },
}));
setupReactTestEnvironment();

function Page({ enabled }: { enabled: boolean }) {
  const fold = useBookFold(enabled);
  return <>{fold?.left ?? 'flat'}</>;
}

it('shares the observer across screens and forgets the last fold on opt-out', () => {
  let home!: ReactTestRenderer;
  let chat!: ReactTestRenderer;
  act(() => {
    home = create(<Page enabled={false} />);
  });
  expect(native.observe).not.toHaveBeenCalled();
  act(() => home.update(<Page enabled />));
  act(() => {
    native.event({ left: 384, right: 384, width: 768 });
  });
  act(() => {
    chat = create(<Page enabled />);
  });
  expect(native.observe.mock.calls).toEqual([[true]]);
  expect(chat.toJSON()).toBe('384');
  act(() => home.update(<Page enabled={false} />));
  expect(home.toJSON()).toBe('flat');
  expect(native.remove).not.toHaveBeenCalled();
  act(() => chat.unmount());
  expect(native.observe.mock.calls).toEqual([[true], [false]]);
  expect(native.remove).toHaveBeenCalledOnce();
  act(() => home.update(<Page enabled />));
  expect(home.toJSON()).toBe('flat');
  act(() => home.unmount());
});
