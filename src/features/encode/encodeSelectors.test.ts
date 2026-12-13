import { describe, it, expect } from 'vitest';
import { createPixelBuffer } from 'typegpu-stego';
import { createAppStore, type AppStore } from '../../app/store';
import { Algorithm } from '../../constants/algorithms';
import { Sample } from '../../constants/sample';
import { RGBA_CHANNELS } from '../../constants/images';
import { SecretKind } from '../../constants/secrets';
import { DEFAULT_SLOT_STRIDE } from '../../constants/slotStride';
import { rememberImage } from '../../stego/imageStore';
import { packedFileSize } from '../../stego/secrets';
import {
  selectLargestSlotStride,
  selectSecretBytes,
  selectSlotStride,
  selectSlotStrideFits,
} from './encodeSelectors';
import { fileChosen, messageChanged, secretKindChanged, slotStrideChosen } from './encodeSlice';
import { loadCarrier } from './encodeThunks';

// 100x100 pixels with the default masks have 30,000 slots, and the header takes 7 bytes:
// a 500-byte message fits up to slot stride 7, and a 1,000-byte one up to 3.
const SIDE = 100;

/** A store with a 100x100 carrier on the encode page. */
function storeWithCarrier(): AppStore {
  const store = createAppStore();
  const data = new Uint8ClampedArray(SIDE * SIDE * RGBA_CHANNELS);
  const pixels = createPixelBuffer(data, SIDE, SIDE, RGBA_CHANNELS);
  const { id, previewUrl } = rememberImage(new Blob(), { pixels });
  const carrier = {
    id,
    previewUrl,
    name: 'photo.png',
    width: SIDE,
    height: SIDE,
    capacity: 0,
    filledTransparency: false,
  };
  store.dispatch(
    loadCarrier.fulfilled(carrier, 'request', { algorithm: Algorithm.LSB, source: Sample.LAKE }),
  );
  return store;
}

describe('selectSecretBytes', () => {
  it("counts the message's UTF-8 bytes, or the packed file's", () => {
    const store = createAppStore();
    store.dispatch(messageChanged('Café'));
    expect(selectSecretBytes(store.getState())).toBe(5);
    store.dispatch(secretKindChanged(SecretKind.FILE));
    expect(selectSecretBytes(store.getState())).toBe(0);
    store.dispatch(fileChosen({ id: 'file', name: 'notes.pdf', size: 40, url: 'blob:file' }));
    expect(selectSecretBytes(store.getState())).toBe(packedFileSize('notes.pdf', 40));
  });
});

describe('selectSlotStride', () => {
  it('uses the largest slot stride that fits, and follows the secret as it grows', () => {
    const store = storeWithCarrier();
    store.dispatch(messageChanged('x'.repeat(500)));
    expect(selectSlotStride(store.getState())).toBe(7);
    store.dispatch(messageChanged('x'.repeat(1000)));
    expect(selectSlotStride(store.getState())).toBe(3);
    expect(selectSlotStrideFits(store.getState())).toBe(true);
  });

  it('uses the slot stride chosen by hand, which fits only up to the largest', () => {
    const store = storeWithCarrier();
    store.dispatch(messageChanged('x'.repeat(500)));
    store.dispatch(slotStrideChosen(7));
    expect(selectSlotStride(store.getState())).toBe(7);
    expect(selectSlotStrideFits(store.getState())).toBe(true);
    store.dispatch(slotStrideChosen(8));
    expect(selectSlotStride(store.getState())).toBe(8);
    expect(selectSlotStrideFits(store.getState())).toBe(false);
  });

  it('falls back to the default before an image is chosen, or when the secret never fits', () => {
    const empty = createAppStore();
    expect(selectLargestSlotStride(empty.getState())).toBeNull();
    expect(selectSlotStride(empty.getState())).toBe(DEFAULT_SLOT_STRIDE);
    expect(selectSlotStrideFits(empty.getState())).toBe(false);

    const tooBig = storeWithCarrier();
    tooBig.dispatch(messageChanged('x'.repeat(3744)));
    expect(selectLargestSlotStride(tooBig.getState())).toBeNull();
    expect(selectSlotStrideFits(tooBig.getState())).toBe(false);
  });
});
