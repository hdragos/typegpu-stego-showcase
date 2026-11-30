// Hiding secrets in images and reading them back, through typegpu-stego.

import {
  GpuBackendError,
  GpuLsbCodec,
  requestGpuDevice,
  type PixelBuffer,
  type StegoCodec,
} from 'typegpu-stego';
import { Algorithm } from '../constants/algorithms';
import type { ChannelMasks } from '../constants/channelMasks';
import { DEFAULT_SLOT_STRIDE } from '../constants/slotStride';
import { sameMasks, toLibraryMasks } from './channelMasks';
import { packSecret, unpackSecret, type Secret } from './secrets';

let device: Promise<GPUDevice | null> | undefined;

/** The page's GPU device, or null without one. It's looked for once, and every codec shares it. */
function getDevice(): Promise<GPUDevice | null> {
  device ??= requestGpuDevice();
  return device;
}

interface KeptCodec {
  readonly channelMasks: ChannelMasks;
  readonly slotStride: number;
  readonly codec: Promise<StegoCodec>;
}

/** The latest codec made for each algorithm. */
const codecs = new Map<Algorithm, KeptCodec>();

/**
 * The page's codec for `algorithm`, with these channel masks and slot stride. A codec's
 * first GPU calls compile its kernels, so the latest one is kept, and reused while the masks
 * and the slot stride stay the same. Capacity doesn't depend on a codec's GPU, so it's worked
 * out at the default slot stride: the most the image can hold.
 */
export function getCodec(
  algorithm: Algorithm,
  channelMasks: ChannelMasks,
  slotStride: number = DEFAULT_SLOT_STRIDE,
): Promise<StegoCodec> {
  const kept = codecs.get(algorithm);
  if (
    kept !== undefined &&
    sameMasks(kept.channelMasks, channelMasks) &&
    kept.slotStride === slotStride
  ) {
    return kept.codec;
  }
  const codec = createCodec(algorithm, channelMasks, slotStride);
  codecs.set(algorithm, { channelMasks, slotStride, codec });
  return codec;
}

async function createCodec(
  algorithm: Algorithm,
  channelMasks: ChannelMasks,
  slotStride: number,
): Promise<StegoCodec> {
  // The device is already found, so the codec is built from it, rather than through
  // createLsbCodec, which would look for another one.
  const gpuDevice = await getDevice();
  switch (algorithm) {
    case Algorithm.LSB:
      return new GpuLsbCodec({ channelMasks: toLibraryMasks(channelMasks), slotStride }, gpuDevice);
  }
}

/** Hide `secret` in a copy of `carrier`. */
export async function hideSecret(
  codec: StegoCodec,
  carrier: PixelBuffer,
  secret: Secret,
): Promise<PixelBuffer> {
  const payload = await packSecret(secret);
  return retryAfterGpuFailure(() => codec.encode(carrier, payload));
}

/** Read the secret hidden in `image`. */
export async function revealSecret(codec: StegoCodec, image: PixelBuffer): Promise<Secret> {
  return unpackSecret(await retryAfterGpuFailure(() => codec.decode(image)));
}

/**
 * Run `call`, and once more if the GPU failed. When the GPU device is lost, the call
 * running at that moment fails, and the codec runs every later call on the CPU.
 */
async function retryAfterGpuFailure<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (caught) {
    if (caught instanceof GpuBackendError) {
      return call();
    }
    throw caught;
  }
}
