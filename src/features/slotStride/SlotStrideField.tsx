import { useState, type ReactNode } from 'react';
import { NumberField } from '../../components/NumberField';
import { Problem } from '../../constants/messages';
import { MIN_SLOT_STRIDE } from '../../constants/slotStride';
import { parseSlotStride } from '../../stego/slotStride';

interface SlotStrideFieldProps {
  /** The slot stride in use. */
  readonly value: number;
  /** A line under the box, while what's typed is a slot stride. */
  readonly hint: ReactNode;
  /** Marks the slot stride as unusable, such as too big for the secret. */
  readonly invalid?: boolean;
  readonly disabled?: boolean;
  /** Called with each slot stride typed. Text that isn't one yet stays in the box only. */
  readonly onChange: (slotStride: number) => void;
}

/**
 * A box for the slot stride. While it's typed in, the box keeps the text, which may be half
 * a number. Leaving it shows the slot stride in use again.
 */
export function SlotStrideField({
  value,
  hint,
  invalid = false,
  disabled,
  onChange,
}: SlotStrideFieldProps) {
  const [typed, setTyped] = useState<string | null>(null);
  const text = typed ?? String(value);
  const valid = parseSlotStride(text) !== null;
  return (
    <NumberField
      label="Slot stride"
      hideLabel
      hint={valid ? hint : Problem.SLOT_STRIDE_NOT_WHOLE}
      invalid={invalid || !valid}
      disabled={disabled}
      min={MIN_SLOT_STRIDE}
      step={1}
      value={text}
      onChange={(event) => {
        setTyped(event.target.value);
        const slotStride = parseSlotStride(event.target.value);
        if (slotStride !== null) {
          onChange(slotStride);
        }
      }}
      onBlur={() => setTyped(null)}
    />
  );
}
