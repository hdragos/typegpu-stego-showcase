// The run log: what each encode and decode ran, where it ran and how.

import { CodecBackend } from 'typegpu-stego';
import { Operation } from './operations';

/** The name of the Redux slice that keeps the run log, which is also its key in the state. */
export const RUN_LOG_SLICE = 'runLog';

/** The most runs the log keeps. Past it, the oldest are dropped. */
export const MAX_RUN_LOGS = 100;

/** The parts of a run's summary, in order. A view can leave some out, to show them apart. */
export const RunField = {
  OUTCOME: 'outcome',
  ALGORITHM: 'algorithm',
  BACKEND: 'backend',
  DURATION: 'duration',
  IMAGE_SIZE: 'imageSize',
  SECRET_SIZE: 'secretSize',
  SLOT_STRIDE: 'slotStride',
  CHANNEL_MASKS: 'channelMasks',
} as const;
export type RunField = (typeof RunField)[keyof typeof RunField];

/** How the run log shows when a run started, as in "18:42:07": 24-hour, to the second. */
export const RUN_TIME_FORMAT: Intl.DateTimeFormatOptions = {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
};

/** How a run's summary starts, for each operation: when it succeeded, and when it failed. */
export const RUN_HEADLINE: Readonly<
  Record<Operation, { readonly succeeded: string; readonly failed: string }>
> = {
  [Operation.ENCODE]: { succeeded: 'Encoded', failed: 'Encode failed' },
  [Operation.DECODE]: { succeeded: 'Decoded', failed: 'Decode failed' },
};

/** What a run that succeeded did with the secret, before its size, as in "hid 12 bytes". */
export const SECRET_VERB: Readonly<Record<Operation, string>> = {
  [Operation.ENCODE]: 'hid',
  [Operation.DECODE]: 'found',
};

/** Each backend's name in a run's summary. */
export const BACKEND_LABEL: Readonly<Record<CodecBackend, string>> = {
  [CodecBackend.CPU]: 'CPU',
  [CodecBackend.GPU]: 'GPU',
};

/** What a run's settings are called in its summary, before their values. */
export const RunSettingLabel = {
  SLOT_STRIDE: 'slot stride',
  CHANNEL_MASKS: 'channel masks',
} as const;

/** The mark before a run's summary. Screen readers skip it: the headline says the same. */
export const RunMark = {
  SUCCEEDED: '✓',
  FAILED: '✕',
} as const;

/** Between the parts of a run's summary on screen. Screen readers hear a comma instead. */
export const RunPartSeparator = {
  SHOWN: ' · ',
  SPOKEN: ', ',
} as const;

/** How each part of a run's summary stands out. */
export const RunPartTone = {
  SUCCEEDED: 'succeeded',
  FAILED: 'failed',
  /** The backend and the time: what the summary is mostly there to say. */
  KEY: 'key',
  DETAIL: 'detail',
} as const;
export type RunPartTone = (typeof RunPartTone)[keyof typeof RunPartTone];
