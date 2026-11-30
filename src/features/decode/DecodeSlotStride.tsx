import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { Panel } from '../../components/Panel';
import type { Algorithm } from '../../constants/algorithms';
import { SlotStrideField } from '../slotStride/SlotStrideField';
import { changeSlotStride } from './decodeSlice';

/** The slot stride to decode with. Changing it decodes the image again. */
export function DecodeSlotStride({ algorithm }: { readonly algorithm: Algorithm }) {
  const dispatch = useAppDispatch();
  const slotStride = useAppSelector((state) => state.decode.slotStride);
  return (
    <Panel title="Slot stride">
      <SlotStrideField
        value={slotStride}
        hint="The slot stride the image was encoded with. The encode page shows it under the encoded image."
        onChange={(next) => dispatch(changeSlotStride(algorithm, next))}
      />
    </Panel>
  );
}
