import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { Button } from '../../components/Button';
import { ButtonVariant } from '../../components/constants';
import { Panel } from '../../components/Panel';
import { SlotStrideField } from '../slotStride/SlotStrideField';
import { selectLargestSlotStride, selectSlotStride, selectSlotStrideFits } from './encodeSelectors';
import { chooseSlotStride } from './encodeSlice';

/**
 * The slot stride to encode with. It's the largest at which the secret fits, so the secret
 * spreads over the whole image, until one is typed in.
 */
export function EncodeSlotStride() {
  const dispatch = useAppDispatch();
  const hasCarrier = useAppSelector((state) => state.encode.carrier !== null);
  const automatic = useAppSelector((state) => state.encode.slotStride === null);
  const slotStride = useAppSelector(selectSlotStride);
  const largest = useAppSelector(selectLargestSlotStride);
  const fits = useAppSelector(selectSlotStrideFits);

  return (
    <Panel
      title="Slot stride"
      actions={
        automatic ? undefined : (
          <Button
            variant={ButtonVariant.SECONDARY}
            onClick={() => dispatch(chooseSlotStride(null))}
          >
            Use the largest
          </Button>
        )
      }
    >
      <SlotStrideField
        value={slotStride}
        disabled={!hasCarrier}
        invalid={hasCarrier && !fits}
        hint={describeSlotStride(hasCarrier, automatic, largest)}
        onChange={(next) => dispatch(chooseSlotStride(next))}
      />
    </Panel>
  );
}

/** The line under the box: what the slot stride is, and how far it can go. */
function describeSlotStride(hasCarrier: boolean, automatic: boolean, largest: number | null) {
  if (!hasCarrier) {
    return 'The distance between the bits that hold the secret. Choose an image first.';
  }
  if (largest === null) {
    return "The secret doesn't fit in this image, even with every bit.";
  }
  if (automatic) {
    return 'The largest that fits, so the secret spreads over the whole image.';
  }
  return `The secret fits up to slot stride ${largest}.`;
}
