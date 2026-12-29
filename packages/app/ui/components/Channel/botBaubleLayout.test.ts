import { expect, it } from 'vitest';
import {
  BOT_CONTROL_SIZE,
  BOT_TILE_SIZE,
  botHeaderLayout,
} from './botBaubleLayout';

it.each([300, 320, 344, 360, 412, 466, 620])(
  'leaves every bot header action clear of the tile at %i',
  (width) => {
    const { edge, panelLeft, actionWidth, tileOffset } = botHeaderLayout(
      width,
      3,
      true
    );
    const center = width / 2 + tileOffset;
    expect(panelLeft).toBeGreaterThan(edge + BOT_CONTROL_SIZE);
    expect(panelLeft + BOT_CONTROL_SIZE).toBeLessThanOrEqual(
      center - BOT_TILE_SIZE / 2
    );
    expect(center + BOT_TILE_SIZE / 2).toBeLessThan(
      width - edge - 4 - 3 * actionWidth
    );
    if (width >= 352) expect(tileOffset).toBe(0);
  }
);

it('uses the back position at the root of a tab', () => {
  const { panelLeft, edge } = botHeaderLayout(360, 2, false);
  expect(panelLeft).toBe(edge);
});
