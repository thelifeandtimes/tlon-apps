import { describe, expect, it } from 'vitest';

import { paneGeometry, paneWidth, verticalDivision } from './layout';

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
  it('fits the inbox to the actual pages of a book, including cutouts', () => {
    expect(paneGeometry(true, 872, 1, cutouts, fold)).toEqual({
      width: 820,
      pane: 386,
      gap: 36,
    });
  });

  it('ignores a stale fold event, skips Standard and keeps a narrow page usable', () => {
    expect(paneGeometry(true, 780, 1, cutouts, fold)).toEqual({
      width: 728,
      pane: paneWidth(true, 728, 1),
      gap: 0,
    });
    expect(paneGeometry(false, 872, 1, cutouts, fold).pane).toBe(0);
    expect(
      paneGeometry(true, 872, 1, cutouts, {
        left: 550,
        right: 550,
        width: 872,
      }).pane
    ).toBe(0);
    expect(paneGeometry(true, 872, 1.5, cutouts, fold).pane).toBe(0);
  });

  it('never takes space in the default layout', () => {
    expect(paneWidth(false, 1200, 1)).toBe(0);
  });

  it('Split view fits cover, opened and split windows', () => {
    for (const width of [0, 320, 390, 440, 466, 599]) {
      expect(paneWidth(true, width, 1)).toBe(0);
    }
    for (const width of [600, 626, 720, 816, 890, 1366]) {
      const pane = paneWidth(true, width, 1);
      expect(pane).toBeGreaterThanOrEqual(240);
      expect(pane).toBeLessThanOrEqual(340);
      expect(width - pane).toBeGreaterThanOrEqual(360);
    }
  });

  it('keeps a compact alternative for large text', () => {
    expect(paneWidth(true, 720, 1.6)).toBe(0);
    expect(paneWidth(true, 890, 1.6)).toBeGreaterThanOrEqual(320);
  });
});
