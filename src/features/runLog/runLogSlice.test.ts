import { describe, it, expect } from 'vitest';
import { CodecBackend, createPixelBuffer } from 'typegpu-stego';
import { createAppStore } from '../../app/store';
import { Algorithm } from '../../constants/algorithms';
import { DEFAULT_CHANNEL_MASKS } from '../../constants/channelMasks';
import { RGBA_CHANNELS } from '../../constants/images';
import { Operation } from '../../constants/operations';
import { MAX_RUN_LOGS } from '../../constants/runLog';
import { createRunLog, type RunLog } from './runLog';
import { runLogged, selectRun, selectRuns } from './runLogSlice';

const image = createPixelBuffer(new Uint8ClampedArray(RGBA_CHANNELS), 1, 1, RGBA_CHANNELS);

function makeRun(): RunLog {
  return createRunLog({
    operation: Operation.ENCODE,
    algorithm: Algorithm.LSB,
    run: { backend: CodecBackend.CPU, startedAt: 0, durationMs: 1, succeeded: true, value: 0 },
    image,
    channelMasks: DEFAULT_CHANNEL_MASKS,
    slotStride: 1,
    secretBytes: () => 0,
  });
}

describe('the run log', () => {
  it('keeps the latest run first', () => {
    const store = createAppStore();
    const [first, second] = [makeRun(), makeRun()];
    store.dispatch(runLogged(first));
    store.dispatch(runLogged(second));
    expect(selectRuns(store.getState())).toEqual([second, first]);
  });

  it(`keeps the latest ${MAX_RUN_LOGS} runs only`, () => {
    const store = createAppStore();
    const oldest = makeRun();
    store.dispatch(runLogged(oldest));
    for (let i = 0; i < MAX_RUN_LOGS; i++) {
      store.dispatch(runLogged(makeRun()));
    }
    expect(store.getState().runLog.runs).toHaveLength(MAX_RUN_LOGS);
    expect(selectRun(store.getState(), oldest.id)).toBeNull();
  });

  it('finds a run by its id, and nothing without one', () => {
    const store = createAppStore();
    const run = makeRun();
    store.dispatch(runLogged(run));
    expect(selectRun(store.getState(), run.id)).toEqual(run);
    expect(selectRun(store.getState(), null)).toBeNull();
  });
});
