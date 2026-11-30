// What the encode page works out from its state, rather than keeping: the secret's size,
// and the slot stride to encode with.

import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '../../app/store';
import { SecretKind } from '../../constants/secrets';
import { DEFAULT_SLOT_STRIDE } from '../../constants/slotStride';
import { recallPixels } from '../../stego/imageStore';
import { packedFileSize, textToBytes } from '../../stego/secrets';
import { largestSlotStride } from '../../stego/slotStride';

/** How many bytes the secret takes once packed: the message's, or the file's with its envelope. */
export const selectSecretBytes = createSelector(
  [
    (state: RootState) => state.encode.secretKind,
    (state: RootState) => state.encode.message,
    (state: RootState) => state.encode.file,
  ],
  (secretKind, message, file) => {
    if (secretKind === SecretKind.TEXT) {
      return textToBytes(message).length;
    }
    return file === null ? 0 : packedFileSize(file.name, file.size);
  },
);

/**
 * The largest slot stride at which the secret fits in the carrier, with the channel masks.
 * Null before an image is chosen, or when the secret doesn't fit at all.
 */
export const selectLargestSlotStride = createSelector(
  [
    (state: RootState) => state.encode.carrier,
    selectSecretBytes,
    (state: RootState) => state.channelMasks,
  ],
  (carrier, secretBytes, channelMasks) =>
    carrier === null
      ? null
      : largestSlotStride(recallPixels(carrier.id), secretBytes, channelMasks),
);

/** The slot stride to encode with: the one chosen by hand, or else the largest that fits. */
export function selectSlotStride(state: RootState): number {
  return state.encode.slotStride ?? selectLargestSlotStride(state) ?? DEFAULT_SLOT_STRIDE;
}

/** Whether the secret fits in the carrier at the slot stride the page encodes with. */
export function selectSlotStrideFits(state: RootState): boolean {
  const largest = selectLargestSlotStride(state);
  return largest !== null && selectSlotStride(state) <= largest;
}
