import type { CodecBackend, PixelBuffer } from 'typegpu-stego';
import { ALGORITHM_INFO, type Algorithm } from '../../constants/algorithms';
import type { ChannelMasks } from '../../constants/channelMasks';
import type { Operation } from '../../constants/operations';
import {
  BACKEND_LABEL,
  RUN_HEADLINE,
  RunField,
  RunPartTone,
  RunSettingLabel,
  SECRET_VERB,
} from '../../constants/runLog';
import { formatMasks } from '../../stego/channelMasks';
import type { CodecRun } from '../../stego/codec';
import { formatBytes, formatDuration, formatImageSize } from '../../stego/format';

/** How a run ended: the size of the secret it hid or found, or what went wrong. */
export type RunOutcome =
  | { readonly succeeded: true; readonly secretBytes: number }
  | { readonly succeeded: false; readonly problem: string };

/** One encode or decode, as the run log keeps it: what ran, where it ran and how. */
export interface RunLog {
  readonly id: string;
  readonly operation: Operation;
  readonly algorithm: Algorithm;
  readonly backend: CodecBackend;
  /** When it started, in milliseconds since the Unix epoch. */
  readonly startedAt: number;
  readonly durationMs: number;
  /** The size, in pixels, of the image it ran on. */
  readonly imageWidth: number;
  readonly imageHeight: number;
  readonly channelMasks: ChannelMasks;
  readonly slotStride: number;
  readonly outcome: RunOutcome;
}

interface RunLogArgs<T> {
  readonly operation: Operation;
  readonly algorithm: Algorithm;
  readonly run: CodecRun<T>;
  /** The image it ran on. */
  readonly image: PixelBuffer;
  readonly channelMasks: ChannelMasks;
  readonly slotStride: number;
  /** The secret's size, in bytes, from what a run that succeeded gave back. */
  readonly secretBytes: (value: T) => number;
}

/** The run log's entry for a codec run, with an id of its own. */
export function createRunLog<T>({
  operation,
  algorithm,
  run,
  image,
  channelMasks,
  slotStride,
  secretBytes,
}: RunLogArgs<T>): RunLog {
  return {
    id: crypto.randomUUID(),
    operation,
    algorithm,
    backend: run.backend,
    startedAt: run.startedAt,
    durationMs: run.durationMs,
    imageWidth: image.width,
    imageHeight: image.height,
    channelMasks,
    slotStride,
    outcome: run.succeeded
      ? { succeeded: true, secretBytes: secretBytes(run.value) }
      : { succeeded: false, problem: run.problem },
  };
}

/** A part of a run's summary: which field it shows, its text, and how it stands out. */
export interface RunPart {
  readonly field: RunField;
  readonly text: string;
  readonly tone: RunPartTone;
}

/**
 * A run in a few words: how it ended, the algorithm, the backend, the time, the image's
 * size, the secret's size if it succeeded, and the settings.
 */
export function describeRun(run: RunLog): RunPart[] {
  const { outcome } = run;
  const headline = RUN_HEADLINE[run.operation];
  const parts: RunPart[] = [
    outcome.succeeded
      ? { field: RunField.OUTCOME, text: headline.succeeded, tone: RunPartTone.SUCCEEDED }
      : { field: RunField.OUTCOME, text: headline.failed, tone: RunPartTone.FAILED },
    {
      field: RunField.ALGORITHM,
      text: ALGORITHM_INFO[run.algorithm].name,
      tone: RunPartTone.DETAIL,
    },
    { field: RunField.BACKEND, text: BACKEND_LABEL[run.backend], tone: RunPartTone.KEY },
    { field: RunField.DURATION, text: formatDuration(run.durationMs), tone: RunPartTone.KEY },
    {
      field: RunField.IMAGE_SIZE,
      text: formatImageSize(run.imageWidth, run.imageHeight),
      tone: RunPartTone.DETAIL,
    },
  ];
  if (outcome.succeeded) {
    parts.push({
      field: RunField.SECRET_SIZE,
      text: `${SECRET_VERB[run.operation]} ${formatBytes(outcome.secretBytes)}`,
      tone: RunPartTone.DETAIL,
    });
  }
  parts.push(
    {
      field: RunField.SLOT_STRIDE,
      text: `${RunSettingLabel.SLOT_STRIDE} ${run.slotStride}`,
      tone: RunPartTone.DETAIL,
    },
    {
      field: RunField.CHANNEL_MASKS,
      text: `${RunSettingLabel.CHANNEL_MASKS} ${formatMasks(run.channelMasks)}`,
      tone: RunPartTone.DETAIL,
    },
  );
  return parts;
}
