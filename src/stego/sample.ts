// The sample images, so the demo works without an image of your own: pixel art at dusk,
// in colours close to the app's Teletext ones. The big one, a lake, runs on the GPU, and
// the small one, a pear, on the CPU.

import bigSampleUrl from '../assets/sample-lake.png';
import smallSampleUrl from '../assets/sample-pear.png';
import { PNG_TYPE } from '../constants/files';
import { Sample, SAMPLE_FILE_NAME } from '../constants/sample';

const SAMPLE_URL: Readonly<Record<Sample, string>> = {
  [Sample.BIG]: bigSampleUrl,
  [Sample.SMALL]: smallSampleUrl,
};

/** Fetch a sample as a file, so it goes through the same steps as an image you choose. */
export async function loadSample(sample: Sample): Promise<File> {
  const response = await fetch(SAMPLE_URL[sample]);
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  return new File([await response.blob()], SAMPLE_FILE_NAME[sample], { type: PNG_TYPE });
}
