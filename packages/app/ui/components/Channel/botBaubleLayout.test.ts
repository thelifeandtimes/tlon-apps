import { expect, it } from 'vitest';
import {
  BOT_CONTROL_SIZE,
  BOT_TILE_SIZE,
  botHeaderLayout,
} from './botBaubleLayout';

it.each([300, 320, 344, 360, 412, 466, 620])(
  'leaves every bot header action clear of the tile at %i',
  (width) => {
    const { edge, actionWidth, tileOffset } = botHeaderLayout(width, 3);
    const center = width / 2 + tileOffset;
    expect(edge + BOT_CONTROL_SIZE).toBeLessThanOrEqual(
      center - BOT_TILE_SIZE / 2
    );
    expect(center + BOT_TILE_SIZE / 2).toBeLessThan(
      width - edge - 4 - 3 * actionWidth
    );
    if (width >= 352) expect(tileOffset).toBe(0);
  }
);
