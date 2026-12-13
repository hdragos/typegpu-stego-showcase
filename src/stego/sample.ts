// The sample images, so the demo works without an image of your own: pixel art at dusk,
// in colours close to the app's Teletext ones. The lake is big enough for the GPU, and
// the pear small enough that it runs on the CPU.

import lakeUrl from '../assets/sample-lake.png';
import pearUrl from '../assets/sample-pear.png';
import { PNG_TYPE } from '../constants/files';
import { Sample, SAMPLE_FILE_NAME } from '../constants/sample';

const SAMPLE_URL: Readonly<Record<Sample, string>> = {
  [Sample.LAKE]: lakeUrl,
  [Sample.PEAR]: pearUrl,
};

/** Fetch a sample as a file, so it goes through the same steps as an image you choose. */
export async function loadSample(sample: Sample): Promise<File> {
  const response = await fetch(SAMPLE_URL[sample]);
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  return new File([await response.blob()], SAMPLE_FILE_NAME[sample], { type: PNG_TYPE });
}
