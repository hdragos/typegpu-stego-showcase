import { CodecBackend } from 'typegpu-stego';
import { BadgeTone } from '../components/constants';

/** How a result shows the backend, the CPU or the GPU, that produced it. */
export const BACKEND_BADGE: Readonly<
  Record<
    CodecBackend,
    { readonly label: string; readonly description: string; readonly tone: BadgeTone }
  >
> = {
  [CodecBackend.GPU]: {
    label: 'GPU',
    description: 'Ran on the GPU, through WebGPU.',
    tone: BadgeTone.CYAN,
  },
  [CodecBackend.CPU]: {
    label: 'CPU',
    description:
      'Ran on the CPU. The library uses it without WebGPU, and for images too small for the GPU to pay off, or too large for it.',
    tone: BadgeTone.MAGENTA,
  },
};
