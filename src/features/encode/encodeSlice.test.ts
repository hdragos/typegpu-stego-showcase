import { describe, it, expect } from 'vitest';
import { CodecBackend } from 'typegpu-stego';
import { createAppStore } from '../../app/store';
import { Algorithm } from '../../constants/algorithms';
import { Bug } from '../../constants/messages';
import { SecretKind } from '../../constants/secrets';
import { Status } from '../../constants/status';
import { mapChannels } from '../../stego/channelMasks';
import { recallFile, rememberImage } from '../../stego/imageStore';
import { channelMasksChanged } from '../channelMasks/channelMasksSlice';
import {
  chooseSlotStride,
  encodeReducer,
  fileChosen,
  initialEncodeState,
  messageChanged,
  secretKindChanged,
  slotStrideChosen,
  type CarrierInfo,
} from './encodeSlice';
import { encodeSecret, loadCarrier, measureCarrier } from './encodeThunks';

const carrier: CarrierInfo = {
  id: 'carrier',
  name: 'photo.png',
  width: 4,
  height: 4,
  previewUrl: 'blob:carrier',
  capacity: 3,
  filledTransparency: false,
};
const result = {
  id: 'result',
  name: 'photo-encoded.png',
  width: 4,
  height: 4,
  previewUrl: 'blob:result',
  slotStride: 7,
  backend: CodecBackend.GPU,
};
const loadArgs = { algorithm: Algorithm.LSB, file: null };

describe('encodeReducer', () => {
  it('drops the encoded image when the message changes', () => {
    const next = encodeReducer({ ...initialEncodeState, carrier, result }, messageChanged('new'));
    expect(next.message).toBe('new');
    expect(next.result).toBeNull();
  });

  it('drops the encoded image when it switches between the message and the file', () => {
    const next = encodeReducer(
      { ...initialEncodeState, carrier, result },
      secretKindChanged(SecretKind.FILE),
    );
    expect(next).toMatchObject({ secretKind: SecretKind.FILE, result: null });
  });

  it('drops the encoded image when another file is chosen', () => {
    const file = { id: 'file', name: 'notes.pdf', size: 5, url: 'blob:file' };
    const next = encodeReducer({ ...initialEncodeState, carrier, result }, fileChosen(file));
    expect(next).toMatchObject({ file, result: null });
  });

  it('drops the encoded image when another slot stride is chosen, or the largest again', () => {
    const chosen = encodeReducer({ ...initialEncodeState, carrier, result }, slotStrideChosen(5));
    expect(chosen).toMatchObject({ slotStride: 5, result: null });
    const largest = encodeReducer({ ...chosen, result }, slotStrideChosen(null));
    expect(largest).toMatchObject({ slotStride: null, result: null });
  });

  it('drops the encoded image, and keeps the carrier, when the channel masks change', () => {
    const next = encodeReducer(
      { ...initialEncodeState, carrier, result },
      channelMasksChanged(mapChannels(() => 3)),
    );
    expect(next).toMatchObject({ carrier, result: null });
  });

  it('shows a new carrier, and drops the image encoded into the old one', () => {
    const loading = encodeReducer(
      { ...initialEncodeState, result },
      loadCarrier.pending('request', loadArgs),
    );
    expect(loading.status).toBe(Status.READING_IMAGE);
    const loaded = encodeReducer(loading, loadCarrier.fulfilled(carrier, 'request', loadArgs));
    expect(loaded).toMatchObject({ carrier, result: null, status: Status.IDLE });
  });

  it('updates the capacity of the carrier it measured, and of no other', () => {
    const measured = (carrierId: string) =>
      measureCarrier.fulfilled({ carrierId, capacity: 9 }, 'request', {
        algorithm: Algorithm.LSB,
        carrierId,
      });
    const state = { ...initialEncodeState, carrier };
    expect(encodeReducer(state, measured(carrier.id)).carrier?.capacity).toBe(9);
    expect(encodeReducer(state, measured('another')).carrier?.capacity).toBe(3);
  });

  it('keeps the plain-words problem when encoding fails', () => {
    const failed = encodeReducer(
      { ...initialEncodeState, carrier },
      encodeSecret.rejected(null, 'request', Algorithm.LSB, 'Too big.'),
    );
    expect(failed).toMatchObject({ status: Status.IDLE, problem: 'Too big.', result: null });
  });
});

describe('chooseSlotStride', () => {
  it('lets go of the image encoded with the old slot stride', () => {
    const store = createAppStore();
    const png = new Blob();
    const { id, previewUrl } = rememberImage(png, { file: png });
    const encoded = { ...result, id, previewUrl };
    store.dispatch(encodeSecret.fulfilled(encoded, 'request', Algorithm.LSB));
    store.dispatch(chooseSlotStride(5));
    expect(store.getState().encode).toMatchObject({ slotStride: 5, result: null });
    expect(() => recallFile(id)).toThrow(Bug.NO_FILE_KEPT);
  });
});
