import { describe, it, expect, vi } from 'vitest';
import { CodecBackend } from 'typegpu-stego';
import { createAppStore } from '../../app/store';
import { Algorithm } from '../../constants/algorithms';
import { SecretKind } from '../../constants/secrets';
import { DEFAULT_SLOT_STRIDE } from '../../constants/slotStride';
import { Status } from '../../constants/status';
import { rememberImage, type ImageInfo } from '../../stego/imageStore';
import { encodeSecret } from '../encode/encodeThunks';
import {
  changeSlotStride,
  decodeEncodedResult,
  decodeReducer,
  initialDecodeState,
  slotStrideChanged,
  type DecodeOutcome,
} from './decodeSlice';
import { redecodeImage } from './decodeThunks';

const image: ImageInfo = {
  id: 'image',
  name: 'photo-encoded.png',
  width: 4,
  height: 4,
  previewUrl: 'blob:image',
};
const notFound: DecodeOutcome = { found: false, problem: 'No message.' };
const found: DecodeOutcome = {
  found: true,
  secret: { kind: SecretKind.TEXT, message: 'Meet at noon.' },
  backend: CodecBackend.GPU,
};

describe('decodeReducer', () => {
  it('shows the outcome of decoding the image on screen again', () => {
    const args = { algorithm: Algorithm.LSB, image, slotStride: DEFAULT_SLOT_STRIDE };
    const decoding = decodeReducer(
      { ...initialDecodeState, image, outcome: notFound },
      redecodeImage.pending('request', args),
    );
    expect(decoding).toMatchObject({ image, outcome: null, status: Status.DECODING });
    const decoded = decodeReducer(decoding, redecodeImage.fulfilled(found, 'request', args));
    expect(decoded).toMatchObject({ image, outcome: found, status: Status.IDLE });
  });

  it('ignores the outcome for an image no longer on screen', () => {
    const args = {
      algorithm: Algorithm.LSB,
      image: { ...image, id: 'another' },
      slotStride: DEFAULT_SLOT_STRIDE,
    };
    const decoded = decodeReducer(
      { ...initialDecodeState, image, outcome: notFound, status: Status.DECODING },
      redecodeImage.fulfilled(found, 'request', args),
    );
    expect(decoded).toMatchObject({ image, outcome: notFound, status: Status.IDLE });
  });

  it('ignores the outcome for a slot stride no longer in use', () => {
    // Typing 12 decodes with 1, then with 12. The outcome for 1 can arrive last.
    const args = { algorithm: Algorithm.LSB, image, slotStride: 1 };
    const decoded = decodeReducer(
      { ...initialDecodeState, image, slotStride: 12, outcome: null, status: Status.DECODING },
      redecodeImage.fulfilled(found, 'request', args),
    );
    expect(decoded.outcome).toBeNull();
  });

  it('keeps the slot stride to decode with', () => {
    expect(decodeReducer(initialDecodeState, slotStrideChanged(7)).slotStride).toBe(7);
  });
});

describe('changeSlotStride', () => {
  it('keeps the new slot stride, and does nothing more without an image', () => {
    const store = createAppStore();
    store.dispatch(changeSlotStride(Algorithm.LSB, 7));
    expect(store.getState().decode).toMatchObject({ slotStride: 7, status: Status.IDLE });
  });

  it('does nothing when the slot stride stays the same', () => {
    const store = createAppStore();
    const before = store.getState();
    store.dispatch(changeSlotStride(Algorithm.LSB, DEFAULT_SLOT_STRIDE));
    expect(store.getState()).toBe(before);
  });
});

describe('decodeEncodedResult', () => {
  it('decodes the encoded image with the slot stride it was encoded with', async () => {
    const store = createAppStore();
    const png = new Blob();
    const { id, previewUrl } = rememberImage(png, { file: png });
    const encoded = { ...image, id, previewUrl, slotStride: 19320, backend: CodecBackend.GPU };
    store.dispatch(encodeSecret.fulfilled(encoded, 'request', Algorithm.LSB));
    store.dispatch(decodeEncodedResult(Algorithm.LSB));
    expect(store.getState().decode.slotStride).toBe(19320);
    // Node can't read images, so the decode ends there, with nothing found.
    await vi.waitFor(() => expect(store.getState().decode.status).toBe(Status.IDLE));
  });
});
