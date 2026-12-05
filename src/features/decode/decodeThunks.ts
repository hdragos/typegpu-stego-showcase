import { createAsyncThunk } from '@reduxjs/toolkit';
import type { PixelBuffer } from 'typegpu-stego';
import type { RootState } from '../../app/store';
import { ThunkType } from '../../constants/actions';
import type { Algorithm } from '../../constants/algorithms';
import type { ChannelMasks } from '../../constants/channelMasks';
import { DOWNLOAD_TYPE, SecretKind } from '../../constants/secrets';
import { getCodec, revealSecret } from '../../stego/codec';
import { forgetImage, recallFile, rememberImage, type ImageInfo } from '../../stego/imageStore';
import { readPixels } from '../../stego/images';
import { describeProblem } from '../../stego/problems';
import { forgetSecretFile, rememberSecretFile } from '../../stego/secretFiles';
import type { DecodeOutcome } from './decodeSlice';

interface ThunkConfig {
  readonly state: RootState;
}

interface DecodeImageArgs {
  readonly algorithm: Algorithm;
  readonly file: Blob;
  readonly name: string;
}

interface Decoded {
  /** The image, or null if it couldn't be read. */
  readonly image: ImageInfo | null;
  readonly outcome: DecodeOutcome;
}

/**
 * The file the decode page found last, if any. A new decode replaces the outcome that
 * shows it, so it's let go of when the next decode starts.
 */
let foundFileId: string | undefined;

function forgetFoundFile(): void {
  forgetSecretFile(foundFileId);
  foundFileId = undefined;
}

/**
 * Read an image and decode its secret. It never rejects: an image without a secret is an
 * outcome to show, with the reason in plain words.
 */
export const decodeImage = createAsyncThunk<Decoded, DecodeImageArgs, ThunkConfig>(
  ThunkType.DECODE_IMAGE,
  async ({ algorithm, file, name }, { getState }) => {
    forgetImage(getState().decode.image?.id);
    forgetFoundFile();
    let pixels: PixelBuffer;
    try {
      pixels = await readPixels(file);
    } catch (caught) {
      return { image: null, outcome: notFound(caught) };
    }
    const { id, previewUrl } = rememberImage(file, { file });
    const image = { id, previewUrl, name, width: pixels.width, height: pixels.height };
    const { channelMasks, decode } = getState();
    return { image, outcome: await findSecret(algorithm, channelMasks, decode.slotStride, pixels) };
  },
);

interface RedecodeImageArgs {
  readonly algorithm: Algorithm;
  readonly image: ImageInfo;
  /** The slot stride to decode with. An outcome for a slot stride since replaced is dropped. */
  readonly slotStride: number;
}

/**
 * Decode the image on screen again, such as with new channel masks or another slot stride.
 * It never rejects either.
 */
export const redecodeImage = createAsyncThunk<DecodeOutcome, RedecodeImageArgs, ThunkConfig>(
  ThunkType.REDECODE_IMAGE,
  async ({ algorithm, image, slotStride }, { getState }) => {
    forgetFoundFile();
    try {
      const pixels = await readPixels(recallFile(image.id));
      return await findSecret(algorithm, getState().channelMasks, slotStride, pixels);
    } catch (caught) {
      return notFound(caught);
    }
  },
);

/**
 * The secret hidden in `pixels` and the backend that found it, or why there's none. A file
 * found is kept, to download.
 */
async function findSecret(
  algorithm: Algorithm,
  channelMasks: ChannelMasks,
  slotStride: number,
  pixels: PixelBuffer,
): Promise<DecodeOutcome> {
  try {
    const codec = await getCodec(algorithm, channelMasks, slotStride);
    const { value: secret, backend } = await revealSecret(codec, pixels);
    if (secret.kind === SecretKind.TEXT) {
      return { found: true, secret, backend };
    }
    const content = new Blob([secret.content], { type: DOWNLOAD_TYPE });
    const file = rememberSecretFile(content, secret.name);
    foundFileId = file.id;
    return { found: true, secret: { kind: SecretKind.FILE, file }, backend };
  } catch (caught) {
    return notFound(caught);
  }
}

function notFound(caught: unknown): DecodeOutcome {
  return { found: false, problem: describeProblem(caught) };
}
