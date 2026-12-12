import { ENCODED_NAME_SUFFIX, FILE_EXTENSION, PNG_EXTENSION } from '../constants/files';
import { ByteUnit, DurationUnit, PIXEL_UNIT, SIZE_SEPARATOR } from '../constants/messages';
import {
  MILLISECONDS_PER_SECOND,
  PRECISE_DURATION_BELOW_MS,
  PRECISE_MILLISECOND_DIGITS,
  SECOND_DIGITS,
} from '../constants/time';

/** A byte count in words, such as "1 byte" or "1,024 bytes". */
export function formatBytes(count: number): string {
  return `${count.toLocaleString()} ${count === 1 ? ByteUnit.ONE : ByteUnit.MANY}`;
}

/** A duration, such as "3.4 ms", "14 ms" or "1.25 s". */
export function formatDuration(milliseconds: number): string {
  if (milliseconds < PRECISE_DURATION_BELOW_MS) {
    return `${milliseconds.toFixed(PRECISE_MILLISECOND_DIGITS)} ${DurationUnit.MILLISECONDS}`;
  }
  if (milliseconds < MILLISECONDS_PER_SECOND) {
    return `${Math.round(milliseconds)} ${DurationUnit.MILLISECONDS}`;
  }
  const seconds = milliseconds / MILLISECONDS_PER_SECOND;
  return `${seconds.toFixed(SECOND_DIGITS)} ${DurationUnit.SECONDS}`;
}

/** An image's size, such as "1280 × 800 pixels". */
export function formatImageSize(width: number, height: number): string {
  return `${width}${SIZE_SEPARATOR}${height} ${PIXEL_UNIT}`;
}

/** The name of an image once a message is encoded in it: `holiday.jpg` becomes `holiday-encoded.png`. */
export function encodedFileName(name: string): string {
  return `${name.replace(FILE_EXTENSION, '')}${ENCODED_NAME_SUFFIX}${PNG_EXTENSION}`;
}
