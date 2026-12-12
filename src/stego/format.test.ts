import { describe, it, expect } from 'vitest';
import { encodedFileName, formatBytes, formatDuration, formatImageSize } from './format';

describe('formatBytes', () => {
  it('uses the singular for one byte only', () => {
    expect(formatBytes(1)).toBe('1 byte');
    expect(formatBytes(0)).toBe('0 bytes');
    expect(formatBytes(42)).toBe('42 bytes');
  });
});

describe('formatDuration', () => {
  it('shows tenths of a millisecond below 10 ms', () => {
    expect(formatDuration(3.42)).toBe('3.4 ms');
    expect(formatDuration(0)).toBe('0.0 ms');
  });

  it('shows whole milliseconds below a second', () => {
    expect(formatDuration(14.4)).toBe('14 ms');
    expect(formatDuration(999)).toBe('999 ms');
  });

  it('shows seconds from a second on', () => {
    expect(formatDuration(1000)).toBe('1.00 s');
    expect(formatDuration(1254)).toBe('1.25 s');
  });
});

describe('formatImageSize', () => {
  it('shows the width, then the height', () => {
    expect(formatImageSize(1280, 800)).toBe('1280 × 800 pixels');
  });
});

describe('encodedFileName', () => {
  it('swaps the extension for -encoded.png', () => {
    expect(encodedFileName('holiday.jpg')).toBe('holiday-encoded.png');
    expect(encodedFileName('archive.tar.gz')).toBe('archive.tar-encoded.png');
  });

  it('works for a name without an extension', () => {
    expect(encodedFileName('notes')).toBe('notes-encoded.png');
  });
});
