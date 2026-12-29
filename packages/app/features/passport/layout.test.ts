import { describe, expect, it } from 'vitest';

import {
  layoutFlags,
  paneGeometry,
  paneWidth,
  passportModes,
  selectedLayout,
  verticalDivision,
} from './layout';

describe('passport preferences', () => {
  it('leaves existing installations on the original layout', () => {
    expect(selectedLayout({})).toBe('off');
    expect(selectedLayout({ passportThreads: true })).toBe('passportThreads');
    expect(layoutFlags('passportSplit')).toEqual({
      passportInbox: false,
      passportDock: false,
      passportThreads: false,
      passportSplit: true,
    });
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

describe('reserved regions', () => {
  const crease = { kind: 'division', frame: { x: 438, width: 0, height: 610 } };

  it('finds the vertical crease after a camera cutout', () => {
    expect(
      verticalDivision([{ ...crease, kind: 'occlusion' }, crease], 876)
    ).toEqual({ left: 438, right: 438, width: 876 });
    expect(
      verticalDivision(
        [{ ...crease, frame: { ...crease.frame, width: 20 } }],
        876
      )
    ).toEqual({ left: 438, right: 458, width: 876 });
  });

  it('ignores tabletop, offscreen and non-dividing regions', () => {
    expect(verticalDivision([crease], 400)).toBeNull();
    expect(verticalDivision([], 876)).toBeNull();
    expect(
      verticalDivision(
        [
          { ...crease, kind: 'occlusion' },
          { ...crease, frame: { x: 10, width: 840, height: 4 } },
        ],
        876
      )
    ).toBeNull();
  });
});

describe('adaptive widths', () => {
  const fold = { left: 410, right: 430, width: 872 };
  const cutouts = { left: 16, right: 36 };
  it.each(passportModes)(
    'fits %s to the actual pages of a book, including cutouts',
    (mode) => {
      expect(paneGeometry(mode, 872, 1, cutouts, fold)).toEqual({
        width: 820,
        pane: mode === 'passportThreads' ? 398 : 386,
        gap: 36,
      });
    }
  );

  it('ignores a stale fold event, skips Standard and keeps a narrow page usable', () => {
    expect(paneGeometry('passportInbox', 780, 1, cutouts, fold)).toEqual({
      width: 728,
      pane: paneWidth('passportInbox', 728, 1),
      gap: 0,
    });
    expect(paneGeometry('off', 872, 1, cutouts, fold).pane).toBe(0);
    expect(
      paneGeometry('passportInbox', 872, 1, cutouts, {
        left: 550,
        right: 550,
        width: 872,
      }).pane
    ).toBe(0);
    expect(paneGeometry('passportThreads', 872, 1.5, cutouts, fold).pane).toBe(
      0
    );
  });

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
