import { useSyncExternalStore } from 'react';
import { DeviceEventEmitter, NativeModules, Platform } from 'react-native';

import type { BookFold } from './layout';

// The tab list, an open channel and the reader can be mounted together.
// Listen once per React runtime, only while an experiment is enabled.
const listeners = new Set<() => void>();
let current: BookFold | null = null;
let subscription: { remove: () => void } | undefined;

function subscribe(listener: () => void) {
  const observer = NativeModules.TlonBookFold;
  if (!observer) return () => {};
  listeners.add(listener);
  if (listeners.size === 1) {
    subscription = DeviceEventEmitter.addListener(
      'tlonBookFold',
      (fold: BookFold | null) => {
        current = fold;
        listeners.forEach((notify) => notify());
      }
    );
    observer.setObserving(true);
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      observer.setObserving(false);
      subscription?.remove();
      subscription = undefined;
      current = null;
    }
  };
}

const read = () => current;
const empty = () => null;
const skip = () => () => {};

export function useBookFold(enabled: boolean) {
  const supported = enabled && Platform.OS === 'android';
  return useSyncExternalStore(
    supported ? subscribe : skip,
    supported ? read : empty,
    empty
  );
}
