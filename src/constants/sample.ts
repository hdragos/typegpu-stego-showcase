// The sample images, so the demo works without an image of your own. There are two sizes,
// to show both backends: the library runs big images on the GPU, and small ones on the CPU.
// The pictures can change, but each must stay on its side of the library's threshold of
// 65,536 pixels (256 × 256).

/** The sample images, by size. */
export const Sample = {
  /** Big enough that it runs on the GPU, when the browser has one. */
  BIG: 'big',
  /** Small enough that it always runs on the CPU. */
  SMALL: 'small',
} as const;
export type Sample = (typeof Sample)[keyof typeof Sample];

/** Every sample, in button order: the big one, then the small one. */
export const SAMPLES: readonly Sample[] = [Sample.BIG, Sample.SMALL];

/** The name each sample goes by, as if it were a file you chose. */
export const SAMPLE_FILE_NAME: Readonly<Record<Sample, string>> = {
  [Sample.BIG]: 'sample-lake.png',
  [Sample.SMALL]: 'sample-pear.png',
};

/** Each sample's button. */
export const SAMPLE_LABEL: Readonly<Record<Sample, string>> = {
  [Sample.BIG]: 'Big sample',
  [Sample.SMALL]: 'Small sample',
};
