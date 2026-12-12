// Hiding secrets in images and reading them back, through typegpu-stego.

import {
  GpuBackendError,
  GpuLsbCodec,
  requestGpuDevice,
  type CodecBackend,
  type PixelBuffer,
  type StegoCodec,
} from 'typegpu-stego';
import { Algorithm } from '../constants/algorithms';
import type { ChannelMasks } from '../constants/channelMasks';
import { DEFAULT_SLOT_STRIDE } from '../constants/slotStride';
import { sameMasks, toLibraryMasks } from './channelMasks';
import { describeProblem } from './problems';
import { packSecret, unpackSecret, type Secret } from './secrets';

/** A codec that says which backend, the CPU or the GPU, runs a call on an image. */
export interface PageCodec extends StegoCodec {
  backendFor(carrierImage: PixelBuffer): CodecBackend;
}

/**
 * How a codec call went: the backend that ran it, when it started and how long it took,
 * and what it gave back, or what went wrong, in plain words.
 */
export type CodecRun<T> = {
  readonly backend: CodecBackend;
  /** When it started, in milliseconds since the Unix epoch. */
  readonly startedAt: number;
  readonly durationMs: number;
} & (
  | { readonly succeeded: true; readonly value: T }
  | { readonly succeeded: false; readonly problem: string }
);

/** A call that fails on the GPU is tried once more, and the retry runs on the CPU. */
const MAX_TRIES = 2;

let device: Promise<GPUDevice | null> | undefined;

/** The page's GPU device, or null without one. It's looked for once, and every codec shares it. */
function getDevice(): Promise<GPUDevice | null> {
  device ??= requestGpuDevice();
  return device;
}

interface KeptCodec {
  readonly channelMasks: ChannelMasks;
  readonly slotStride: number;
  readonly codec: Promise<PageCodec>;
}

/** The latest codec made for each algorithm. */
const codecs = new Map<Algorithm, KeptCodec>();

/**
 * The page's codec for `algorithm`, with these channel masks and slot stride. The latest one
 * is kept, and reused while the masks and the slot stride stay the same. Capacity doesn't
 * depend on a codec's GPU, so it's worked out at the default slot stride: the most the image
 * can hold.
 */
export function getCodec(
  algorithm: Algorithm,
  channelMasks: ChannelMasks,
  slotStride: number = DEFAULT_SLOT_STRIDE,
): Promise<PageCodec> {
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
): Promise<PageCodec> {
  // The device is already found, so the codec is built from it, rather than through
  // createLsbCodec, which would look for another one.
  const gpuDevice = await getDevice();
  switch (algorithm) {
    case Algorithm.LSB:
      return new GpuLsbCodec({ channelMasks: toLibraryMasks(channelMasks), slotStride }, gpuDevice);
  }
}

/**
 * Hide `secret` in a copy of `carrier`. The run times the codec alone. Packing the secret
 * comes first, and throws if the secret can't be packed.
 */
export async function hideSecret(
  codec: PageCodec,
  carrier: PixelBuffer,
  secret: Secret,
): Promise<CodecRun<PixelBuffer>> {
  const payload = await packSecret(secret);
  return runOnCodec(codec, carrier, () => codec.encode(carrier, payload));
}

/**
 * Read the secret hidden in `image`. The run times the codec alone, and fails as well if
 * the bytes it found aren't a secret.
 */
export async function revealSecret(
  codec: PageCodec,
  image: PixelBuffer,
): Promise<CodecRun<Secret>> {
  const run = await runOnCodec(codec, image, () => codec.decode(image));
  if (!run.succeeded) {
    return run;
  }
  const { backend, startedAt, durationMs } = run;
  try {
    return {
      backend,
      startedAt,
      durationMs,
      succeeded: true,
      value: await unpackSecret(run.value),
    };
  } catch (caught) {
    return { backend, startedAt, durationMs, succeeded: false, problem: describeProblem(caught) };
  }
}

/**
 * Run `call` on `image`, and time it. When the GPU device is lost, the call running at that
 * moment fails, and the codec runs every later call on the CPU, so it's tried once more.
 * The run is that of the last try.
 */
async function runOnCodec<T>(
  codec: PageCodec,
  image: PixelBuffer,
  call: () => Promise<T>,
  triesLeft: number = MAX_TRIES,
): Promise<CodecRun<T>> {
  const backend = codec.backendFor(image);
  const startedAt = Date.now();
  const start = performance.now();
  try {
    const value = await call();
    return { backend, startedAt, durationMs: performance.now() - start, succeeded: true, value };
  } catch (caught) {
    if (caught instanceof GpuBackendError && triesLeft > 1) {
      return runOnCodec(codec, image, call, triesLeft - 1);
    }
    const durationMs = performance.now() - start;
    return { backend, startedAt, durationMs, succeeded: false, problem: describeProblem(caught) };
  }
}
