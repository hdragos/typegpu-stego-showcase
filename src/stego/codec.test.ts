import { describe, it, expect } from 'vitest';
import {
  CodecBackend,
  createPixelBuffer,
  MalformedStegoError,
  type PixelBuffer,
} from 'typegpu-stego';
import { Algorithm } from '../constants/algorithms';
import { Channel, DEFAULT_CHANNEL_MASKS, type ChannelMasks } from '../constants/channelMasks';
import { RGBA_CHANNELS } from '../constants/images';
import { SecretKind } from '../constants/secrets';
import { getCodec, hideSecret, revealSecret } from './codec';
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

const message: Secret = { kind: SecretKind.TEXT, message: 'Meet at noon.' };

describe('hideSecret and revealSecret', () => {
  it('round-trip a message in any language, with emoji', async () => {
    const codec = await getCodec(Algorithm.LSB, DEFAULT_CHANNEL_MASKS);
    const secret: Secret = { kind: SecretKind.TEXT, message: 'Café ☕, 東京, Ελλάδα 🙂' };
    const { value: encoded } = await hideSecret(codec, makeImage(64, 64), secret);
    expect((await revealSecret(codec, encoded)).value).toEqual(secret);
  });

  it('round-trip a file, with its name', async () => {
    const codec = await getCodec(Algorithm.LSB, DEFAULT_CHANNEL_MASKS);
    const secret: Secret = {
      kind: SecretKind.FILE,
      name: 'notes.pdf',
      content: new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x00, 0xff]),
    };
    const { value: encoded } = await hideSecret(codec, makeImage(64, 64), secret);
    expect((await revealSecret(codec, encoded)).value).toEqual(secret);
  });

  it('round-trip a message with other channel masks', async () => {
    const codec = await getCodec(Algorithm.LSB, masks(3, 0, 129));
    const { value: encoded } = await hideSecret(codec, makeImage(64, 64), message);
    expect((await revealSecret(codec, encoded)).value).toEqual(message);
  });

  it('find nothing with masks other than the ones a message was encoded with', async () => {
    const encoder = await getCodec(Algorithm.LSB, masks(3, 0, 129));
    const { value: encoded } = await hideSecret(encoder, makeImage(64, 64), message);
    const decoder = await getCodec(Algorithm.LSB, DEFAULT_CHANNEL_MASKS);
    await expect(revealSecret(decoder, encoded)).rejects.toBeInstanceOf(MalformedStegoError);
  });

  it('round-trip a message with a slot stride', async () => {
    const codec = await getCodec(Algorithm.LSB, DEFAULT_CHANNEL_MASKS, 7);
    const { value: encoded } = await hideSecret(codec, makeImage(64, 64), message);
    expect((await revealSecret(codec, encoded)).value).toEqual(message);
  });

  it('find nothing with a slot stride other than the one a message was encoded with', async () => {
    const encoder = await getCodec(Algorithm.LSB, DEFAULT_CHANNEL_MASKS, 7);
    const { value: encoded } = await hideSecret(encoder, makeImage(64, 64), message);
    const decoder = await getCodec(Algorithm.LSB, DEFAULT_CHANNEL_MASKS, 5);
    await expect(revealSecret(decoder, encoded)).rejects.toBeInstanceOf(MalformedStegoError);
  });

  it('say which backend ran them: the CPU, as Node has no WebGPU', async () => {
    const codec = await getCodec(Algorithm.LSB, DEFAULT_CHANNEL_MASKS);
    const encoded = await hideSecret(codec, makeImage(64, 64), message);
    expect(encoded.backend).toBe(CodecBackend.CPU);
    expect((await revealSecret(codec, encoded.value)).backend).toBe(CodecBackend.CPU);
  });

  it('find nothing in an image without a message', async () => {
    const codec = await getCodec(Algorithm.LSB, DEFAULT_CHANNEL_MASKS);
    await expect(revealSecret(codec, makeImage(64, 64))).rejects.toBeInstanceOf(
      MalformedStegoError,
    );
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
