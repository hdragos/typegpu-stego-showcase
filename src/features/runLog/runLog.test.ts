import { describe, it, expect } from 'vitest';
import { CodecBackend, createPixelBuffer } from 'typegpu-stego';
import { Algorithm } from '../../constants/algorithms';
import { DEFAULT_CHANNEL_MASKS } from '../../constants/channelMasks';
import { RGBA_CHANNELS } from '../../constants/images';
import { Problem } from '../../constants/messages';
import { Operation } from '../../constants/operations';
import { RunField } from '../../constants/runLog';
import type { CodecRun } from '../../stego/codec';
import { createRunLog, describeRun } from './runLog';

const image = createPixelBuffer(new Uint8ClampedArray(4 * 2 * RGBA_CHANNELS), 4, 2, RGBA_CHANNELS);
const timing = { backend: CodecBackend.GPU, startedAt: 1_700_000_000_000, durationMs: 14.2 };
const settings = {
  algorithm: Algorithm.LSB,
  image,
  channelMasks: DEFAULT_CHANNEL_MASKS,
  slotStride: 7,
  secretBytes: (secret: string) => secret.length,
};
const succeeded: CodecRun<string> = { ...timing, succeeded: true, value: 'Meet at noon.' };
const failed: CodecRun<string> = { ...timing, succeeded: false, problem: Problem.NO_MESSAGE };

describe('createRunLog', () => {
  it('keeps what ran, where it ran and how, and the size of the secret', () => {
    const run = createRunLog({ operation: Operation.ENCODE, run: succeeded, ...settings });
    expect(run).toEqual({
      id: expect.any(String),
      operation: Operation.ENCODE,
      algorithm: Algorithm.LSB,
      ...timing,
      imageWidth: 4,
      imageHeight: 2,
      channelMasks: DEFAULT_CHANNEL_MASKS,
      slotStride: 7,
      outcome: { succeeded: true, secretBytes: 13 },
    });
  });

  it('keeps what went wrong in a run that failed', () => {
    const run = createRunLog({ operation: Operation.DECODE, run: failed, ...settings });
    expect(run.outcome).toEqual({ succeeded: false, problem: Problem.NO_MESSAGE });
  });

  it('gives every run an id of its own', () => {
    const first = createRunLog({ operation: Operation.ENCODE, run: succeeded, ...settings });
    const second = createRunLog({ operation: Operation.ENCODE, run: succeeded, ...settings });
    expect(first.id).not.toBe(second.id);
  });
});

describe('describeRun', () => {
  it('sums up a run that succeeded, with the size of the secret', () => {
    const run = createRunLog({ operation: Operation.ENCODE, run: succeeded, ...settings });
    expect(describeRun(run).map((part) => part.text)).toEqual([
      'Encoded',
      'LSB',
      'GPU',
      '14 ms',
      '4 × 2 pixels',
      'hid 13 bytes',
      'slot stride 7',
      'channel masks 1, 1, 1',
    ]);
  });

  it('sums up a run that failed, without a secret', () => {
    const run = createRunLog({ operation: Operation.DECODE, run: failed, ...settings });
    expect(describeRun(run).map((part) => part.text)).toEqual([
      'Decode failed',
      'LSB',
      'GPU',
      '14 ms',
      '4 × 2 pixels',
      'slot stride 7',
      'channel masks 1, 1, 1',
    ]);
  });

  it('names the field each part shows, in the order of RunField', () => {
    const run = createRunLog({ operation: Operation.ENCODE, run: succeeded, ...settings });
    expect(describeRun(run).map((part) => part.field)).toEqual(Object.values(RunField));
  });
});
