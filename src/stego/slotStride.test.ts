import { describe, it, expect } from 'vitest';
import { createPixelBuffer, type PixelBuffer } from 'typegpu-stego';
import { DEFAULT_CHANNEL_MASKS } from '../constants/channelMasks';
import { RGBA_CHANNELS } from '../constants/images';
import { mapChannels } from './channelMasks';
import { largestSlotStride, parseSlotStride } from './slotStride';

function blankImage(width: number, height: number): PixelBuffer {
  const data = new Uint8ClampedArray(width * height * RGBA_CHANNELS);
  return createPixelBuffer(data, width, height, RGBA_CHANNELS);
}

describe('parseSlotStride', () => {
  it('reads a whole number of 1 or more', () => {
    expect(parseSlotStride('1')).toBe(1);
    expect(parseSlotStride('7')).toBe(7);
    expect(parseSlotStride(' 12 ')).toBe(12);
    expect(parseSlotStride('1e3')).toBe(1000);
  });

  it('rejects anything else', () => {
    for (const text of ['', '  ', '0', '-3', '2.5', 'abc', '9007199254740992']) {
      expect(parseSlotStride(text), text).toBeNull();
    }
  });
});

describe('largestSlotStride', () => {
  // 100x100 pixels with the default masks have 30,000 slots, and the header takes 7 bytes:
  // the worked example in typegpu-stego's slotStrideToFill.
  const image = blankImage(100, 100);

  it('finds the largest slot stride a secret fits at', () => {
    expect(largestSlotStride(image, 500, DEFAULT_CHANNEL_MASKS)).toBe(7);
    expect(largestSlotStride(image, 1000, DEFAULT_CHANNEL_MASKS)).toBe(3);
  });

  it('spreads further with more bits selected', () => {
    // Three bits each: 90,000 slots, so floor(89,999 / 4,055) = 22.
    const threeBitsEach = mapChannels(() => 7);
    expect(largestSlotStride(image, 500, threeBitsEach)).toBe(22);
  });

  it('gives 1 for a secret that only fits with every bit, and null for one that never fits', () => {
    // floor(30,000 / 8) = 3,750 bytes, minus the 7-byte header.
    expect(largestSlotStride(image, 3743, DEFAULT_CHANNEL_MASKS)).toBe(1);
    expect(largestSlotStride(image, 3744, DEFAULT_CHANNEL_MASKS)).toBeNull();
  });
});
