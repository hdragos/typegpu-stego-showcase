import { createSlice, isAnyOf, type PayloadAction } from '@reduxjs/toolkit';
import type { AppThunk } from '../../app/store';
import type { Algorithm } from '../../constants/algorithms';
import { Problem } from '../../constants/messages';
import { Operation } from '../../constants/operations';
import type { SecretKind } from '../../constants/secrets';
import { DEFAULT_SLOT_STRIDE } from '../../constants/slotStride';
import { Status } from '../../constants/status';
import { recallFile, type ImageInfo } from '../../stego/imageStore';
import type { SecretFileInfo } from '../../stego/secretFiles';
import { decodeImage, redecodeImage } from './decodeThunks';

/** A secret found in an image, as Redux keeps it: a file is kept elsewhere, by id. */
export type FoundSecret =
  | { readonly kind: typeof SecretKind.TEXT; readonly message: string }
  | { readonly kind: typeof SecretKind.FILE; readonly file: SecretFileInfo };

/**
 * What decoding an image found: its secret, or why it has none, with the id of the run that
 * decoded it, in the run log. The id is null when no codec ran, such as for an image that
 * couldn't be read.
 */
export type DecodeOutcome =
  | { readonly found: true; readonly secret: FoundSecret; readonly runId: string }
  | { readonly found: false; readonly problem: string; readonly runId: string | null };

export interface DecodeState {
  /** The image being decoded, once it's been read. */
  readonly image: ImageInfo | null;
  /** The slot stride to decode with: the one the image was encoded with. */
  readonly slotStride: number;
  readonly outcome: DecodeOutcome | null;
  readonly status: Status;
}

export const initialDecodeState: DecodeState = {
  image: null,
  slotStride: DEFAULT_SLOT_STRIDE,
  outcome: null,
  status: Status.IDLE,
};

const decodeSlice = createSlice({
  name: Operation.DECODE,
  initialState: initialDecodeState,
  reducers: {
    slotStrideChanged(state, action: PayloadAction<number>) {
      state.slotStride = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(decodeImage.fulfilled, (state, action) => {
        state.image = action.payload.image;
        state.outcome = action.payload.outcome;
        state.status = Status.IDLE;
      })
      .addCase(redecodeImage.fulfilled, (state, action) => {
        state.status = Status.IDLE;
        // Another image, or another slot stride, may have replaced it while it was decoded.
        const { image, slotStride } = action.meta.arg;
        if (state.image?.id === image.id && state.slotStride === slotStride) {
          state.outcome = action.payload;
        }
      })
      .addMatcher(isAnyOf(decodeImage.pending, redecodeImage.pending), (state) => {
        state.status = Status.DECODING;
        state.outcome = null;
      })
      .addMatcher(isAnyOf(decodeImage.rejected, redecodeImage.rejected), (state, action) => {
        state.status = Status.IDLE;
        const problem = action.error.message ?? Problem.UNEXPECTED;
        state.outcome = { found: false, problem, runId: null };
      });
  },
});

export const { slotStrideChanged } = decodeSlice.actions;
export const decodeReducer = decodeSlice.reducer;

/** Use another slot stride, and decode the image on screen again with it. */
export function changeSlotStride(algorithm: Algorithm, slotStride: number): AppThunk {
  return (dispatch, getState) => {
    if (getState().decode.slotStride === slotStride) {
      return;
    }
    dispatch(slotStrideChanged(slotStride));
    const { image } = getState().decode;
    if (image !== null) {
      void dispatch(redecodeImage({ algorithm, image, slotStride }));
    }
  };
}

/** Decode the image just encoded on the encode page, with the slot stride it was encoded with. */
export function decodeEncodedResult(algorithm: Algorithm): AppThunk {
  return (dispatch, getState) => {
    const result = getState().encode.result;
    if (result !== null) {
      dispatch(slotStrideChanged(result.slotStride));
      void dispatch(decodeImage({ algorithm, file: recallFile(result.id), name: result.name }));
    }
  };
}
