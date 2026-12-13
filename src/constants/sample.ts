// The sample images, so the demo works without an image of your own. There are two sizes,
// to show both backends: the library runs big images on the GPU, and small ones on the CPU.

/** The sample images. */
export const Sample = {
  /** A mountain lake at dusk, 1280 × 800 pixels: big enough for the GPU. */
  LAKE: 'lake',
  /** A pear at dusk, 128 × 128 pixels: small enough that it runs on the CPU. */
  PEAR: 'pear',
} as const;
export type Sample = (typeof Sample)[keyof typeof Sample];

/** Every sample, in button order: the big one, then the small one. */
export const SAMPLES: readonly Sample[] = [Sample.LAKE, Sample.PEAR];

/** The name each sample goes by, as if it were a file you chose. */
export const SAMPLE_FILE_NAME: Readonly<Record<Sample, string>> = {
  [Sample.LAKE]: 'sample-lake.png',
  [Sample.PEAR]: 'sample-pear.png',
};

/** Each sample's button. */
export const SAMPLE_LABEL: Readonly<Record<Sample, string>> = {
  [Sample.LAKE]: 'Big sample',
  [Sample.PEAR]: 'Small sample',
};
