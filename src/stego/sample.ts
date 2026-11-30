// The sample image, so the demo works without a photo of your own: a pixel-art mountain
// lake at dusk, in colours close to the app's Teletext ones.

import sampleUrl from '../assets/sample-lake.png';
import { PNG_TYPE } from '../constants/files';
import { SAMPLE_FILE_NAME } from '../constants/sample';

/** Fetch the sample as a file, so it goes through the same steps as an image you choose. */
export async function loadSample(): Promise<File> {
  const response = await fetch(sampleUrl);
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  return new File([await response.blob()], SAMPLE_FILE_NAME, { type: PNG_TYPE });
}
