import { describe, expect, it } from 'vitest';

import {
  layoutFlags,
  paneWidth,
  passportModes,
  selectedLayout,
} from './layout';

describe('passport preferences', () => {
  it('leaves existing installations on the original layout', () => {
    expect(selectedLayout({})).toBe('off');
  });

  it('switches modes and clears them in one update', () => {
    let flags = { ...layoutFlags('passportInbox'), passportDock: true };
    for (const mode of [...passportModes, 'off'] as const) {
      flags = { ...flags, ...layoutFlags(mode) };
      expect(selectedLayout(flags)).toBe(mode);
      expect(Object.values(flags).filter(Boolean)).toHaveLength(
        mode === 'off' ? 0 : 1
      );
    }
  });
});

describe('adaptive widths', () => {
  it('never takes space in the default layout', () => {
    expect(paneWidth('off', 1200, 1)).toBe(0);
  });

  it.each(passportModes)('%s fits cover, opened and split windows', (mode) => {
    for (const width of [0, 320, 390, 440, 466, 599]) {
      expect(paneWidth(mode, width, 1)).toBe(0);
    }
    for (const width of [600, 626, 720, 816, 890, 1366]) {
      const pane = paneWidth(mode, width, 1);
      expect(pane).toBeGreaterThanOrEqual(76);
      expect(pane).toBeLessThanOrEqual(340);
      expect(width - pane).toBeGreaterThanOrEqual(360);
    }
  });

  it('keeps a compact alternative for large text', () => {
    expect(paneWidth('passportThreads', 720, 1.6)).toBe(0);
    expect(paneWidth('passportDock', 720, 1.6)).toBe(76);
    expect(paneWidth('passportInbox', 890, 1.6)).toBeGreaterThanOrEqual(320);
  });
});
