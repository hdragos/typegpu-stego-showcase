import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RootState } from '../../app/store';
import { MAX_RUN_LOGS, RUN_LOG_SLICE } from '../../constants/runLog';
import type { RunLog } from './runLog';

export interface RunLogState {
  /** The runs kept, the latest first. */
  readonly runs: readonly RunLog[];
}

export const initialRunLogState: RunLogState = { runs: [] };

const runLogSlice = createSlice({
  name: RUN_LOG_SLICE,
  initialState: initialRunLogState,
  reducers: {
    runLogged(state, action: PayloadAction<RunLog>) {
      state.runs.unshift(action.payload);
      state.runs.splice(MAX_RUN_LOGS);
    },
  },
});

export const { runLogged } = runLogSlice.actions;
export const runLogReducer = runLogSlice.reducer;

/** Every run the log keeps, the latest first. */
export function selectRuns(state: RootState): readonly RunLog[] {
  return state.runLog.runs;
}

/** The run with this id, or null if there's no id, or the log no longer keeps that run. */
export function selectRun(state: RootState, runId: string | null): RunLog | null {
  return state.runLog.runs.find((run) => run.id === runId) ?? null;
}
