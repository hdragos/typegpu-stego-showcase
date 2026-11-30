// Reading the slot stride, and finding the largest one a secret fits at.

import { CapacityExceededError, slotStrideToFill, type PixelBuffer } from 'typegpu-stego';
import type { ChannelMasks } from '../constants/channelMasks';
import { MIN_SLOT_STRIDE } from '../constants/slotStride';
import { toLibraryMasks } from './channelMasks';

/** The slot stride typed in a box, or null if it isn't a whole number of 1 or more. */
export function parseSlotStride(text: string): number | null {
  if (text.trim().length === 0) {
    return null;
  }
  const slotStride = Number(text);
  return Number.isSafeInteger(slotStride) && slotStride >= MIN_SLOT_STRIDE ? slotStride : null;
}

/**
 * The largest slot stride at which a secret of `secretBytes` still fits in `carrier`, with
 * these channel masks, so that it spreads over the whole image. Null if it doesn't fit even
 * with every slot.
 */
export function largestSlotStride(
  carrier: PixelBuffer,
  secretBytes: number,
  channelMasks: ChannelMasks,
): number | null {
  try {
    return slotStrideToFill(carrier, secretBytes, { channelMasks: toLibraryMasks(channelMasks) });
  } catch (caught) {
    if (caught instanceof CapacityExceededError) {
      return null;
    }
    throw caught;
  }
}
