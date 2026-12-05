import type { CodecBackend } from 'typegpu-stego';
import { Badge } from '../components/Badge';
import { BACKEND_BADGE } from '../constants/backends';

/** Which backend, the CPU or the GPU, produced a result, to show beside its panel's title. */
export function BackendBadge({ backend }: { readonly backend: CodecBackend }) {
  return <Badge {...BACKEND_BADGE[backend]} />;
}
