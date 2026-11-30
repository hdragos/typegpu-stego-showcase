// The slot stride LSB encodes with: the distance between the slots a secret's bits go into.

/** The smallest slot stride: every slot in turn, from the top-left. */
export const MIN_SLOT_STRIDE = 1;

/**
 * The library's default, and what the decode page starts with. An image decodes only with
 * the slot stride it was encoded with.
 */
export const DEFAULT_SLOT_STRIDE = MIN_SLOT_STRIDE;
