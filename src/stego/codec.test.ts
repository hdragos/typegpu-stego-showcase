import { describe, it, expect } from 'vitest';
import { CodecBackend, createPixelBuffer, GpuBackendError, type PixelBuffer } from 'typegpu-stego';
import { Algorithm } from '../constants/algorithms';
import { Channel, DEFAULT_CHANNEL_MASKS, type ChannelMasks } from '../constants/channelMasks';
import { RGBA_CHANNELS } from '../constants/images';
import { Problem } from '../constants/messages';
import { SecretKind } from '../constants/secrets';
import { getCodec, hideSecret, revealSecret, type CodecRun, type PageCodec } from './codec';
import type { Secret } from './secrets';

/** A small image with varied pixels. Node has no WebGPU, so the codec runs on the CPU. */
function makeImage(width: number, height: number): PixelBuffer {
  const data = new Uint8ClampedArray(width * height * RGBA_CHANNELS);
  for (let i = 0; i < data.length; i++) {
    data[i] = (i * 37 + 11) & 0xff;
  }
  return createPixelBuffer(data, width, height, RGBA_CHANNELS);
}

/** Masks for red, green and blue, in that order. */
function masks(red: number, green: number, blue: number): ChannelMasks {
  return { [Channel.RED]: red, [Channel.GREEN]: green, [Channel.BLUE]: blue };
}

/** What a run gave back. The test fails if the run failed. */
function valueOf<T>(run: CodecRun<T>): T {
  if (!run.succeeded) {
    throw new Error(run.problem);
  }
  return run.value;
}

/** `codec`, as if it ran its first encode on a GPU that was lost partway through it. */
function losingGpuOnFirstEncode(codec: PageCodec): PageCodec {
  let gpuLost = false;
  return {
    name: codec.name,
    capacity: (image) => codec.capacity(image),
    backendFor: () => (gpuLost ? CodecBackend.CPU : CodecBackend.GPU),
    encode: (image, payload) => {
      if (gpuLost) {
        return codec.encode(image, payload);
      }
      gpuLost = true;
      return Promise.reject(new GpuBackendError('The GPU device was lost.'));
    },
    decode: (image) => codec.decode(image),
  };
}

const message: Secret = { kind: SecretKind.TEXT, message: 'Meet at noon.' };
const noMessage = { succeeded: false, problem: Problem.NO_MESSAGE };

describe('hideSecret and revealSecret', () => {
  it('round-trip a message in any language, with emoji', async () => {
    const codec = await getCodec(Algorithm.LSB, DEFAULT_CHANNEL_MASKS);
    const secret: Secret = { kind: SecretKind.TEXT, message: 'Café ☕, 東京, Ελλάδα 🙂' };
    const encoded = valueOf(await hideSecret(codec, makeImage(64, 64), secret));
    expect(valueOf(await revealSecret(codec, encoded))).toEqual(secret);
  });

  it('round-trip a file, with its name', async () => {
    const codec = await getCodec(Algorithm.LSB, DEFAULT_CHANNEL_MASKS);
    const secret: Secret = {
      kind: SecretKind.FILE,
      name: 'notes.pdf',
      content: new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x00, 0xff]),
    };
    const encoded = valueOf(await hideSecret(codec, makeImage(64, 64), secret));
    expect(valueOf(await revealSecret(codec, encoded))).toEqual(secret);
  });

  it('round-trip a message with other channel masks', async () => {
    const codec = await getCodec(Algorithm.LSB, masks(3, 0, 129));
    const encoded = valueOf(await hideSecret(codec, makeImage(64, 64), message));
    expect(valueOf(await revealSecret(codec, encoded))).toEqual(message);
  });

  it('find nothing with masks other than the ones a message was encoded with', async () => {
    const encoder = await getCodec(Algorithm.LSB, masks(3, 0, 129));
    const encoded = valueOf(await hideSecret(encoder, makeImage(64, 64), message));
    const decoder = await getCodec(Algorithm.LSB, DEFAULT_CHANNEL_MASKS);
    expect(await revealSecret(decoder, encoded)).toMatchObject(noMessage);
  });

  it('round-trip a message with a slot stride', async () => {
    const codec = await getCodec(Algorithm.LSB, DEFAULT_CHANNEL_MASKS, 7);
    const encoded = valueOf(await hideSecret(codec, makeImage(64, 64), message));
    expect(valueOf(await revealSecret(codec, encoded))).toEqual(message);
  });

  it('find nothing with a slot stride other than the one a message was encoded with', async () => {
    const encoder = await getCodec(Algorithm.LSB, DEFAULT_CHANNEL_MASKS, 7);
    const encoded = valueOf(await hideSecret(encoder, makeImage(64, 64), message));
    const decoder = await getCodec(Algorithm.LSB, DEFAULT_CHANNEL_MASKS, 5);
    expect(await revealSecret(decoder, encoded)).toMatchObject(noMessage);
  });

  it('find nothing in an image without a message', async () => {
    const codec = await getCodec(Algorithm.LSB, DEFAULT_CHANNEL_MASKS);
    expect(await revealSecret(codec, makeImage(64, 64))).toMatchObject(noMessage);
  });

  it('say which backend ran the call, when it started and how long it took', async () => {
    const codec = await getCodec(Algorithm.LSB, DEFAULT_CHANNEL_MASKS);
    const before = Date.now();
    const run = await hideSecret(codec, makeImage(64, 64), message);
    expect(run.backend).toBe(CodecBackend.CPU);
    expect(run.startedAt).toBeGreaterThanOrEqual(before);
    expect(run.startedAt).toBeLessThanOrEqual(Date.now());
    expect(run.durationMs).toBeGreaterThanOrEqual(0);
  });

  it('try once more on the CPU after the GPU fails', async () => {
    const codec = losingGpuOnFirstEncode(await getCodec(Algorithm.LSB, DEFAULT_CHANNEL_MASKS));
    const run = await hideSecret(codec, makeImage(64, 64), message);
    expect(run).toMatchObject({ succeeded: true, backend: CodecBackend.CPU });
  });
});

describe('getCodec', () => {
  it('reuses the codec while the masks and the slot stride stay the same', async () => {
    const codec = await getCodec(Algorithm.LSB, masks(1, 1, 1), 7);
    expect(await getCodec(Algorithm.LSB, masks(1, 1, 1), 7)).toBe(codec);
    expect(await getCodec(Algorithm.LSB, masks(1, 1, 1), 5)).not.toBe(codec);
    expect(await getCodec(Algorithm.LSB, masks(7, 7, 7), 5)).not.toBe(codec);
  });

  it('works out capacity at the default slot stride: the most an image can hold', async () => {
    const image = makeImage(64, 64);
    const atDefault = await getCodec(Algorithm.LSB, masks(1, 1, 1));
    const atSeven = await getCodec(Algorithm.LSB, masks(1, 1, 1), 7);
    expect(atDefault.capacity(image)).toBeGreaterThan(atSeven.capacity(image));
  });

  it('makes a codec with the masks asked for', async () => {
    const image = makeImage(64, 64);
    const oneBitEach = await getCodec(Algorithm.LSB, masks(1, 1, 1));
    const threeBitsEach = await getCodec(Algorithm.LSB, masks(7, 7, 7));
    expect(threeBitsEach.capacity(image)).toBeGreaterThan(oneBitEach.capacity(image));
  });
});
