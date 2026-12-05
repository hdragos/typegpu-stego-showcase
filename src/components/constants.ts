// Constants for the generic UI components. Nothing here knows about steganography.

import type { AriaRole } from 'react';

/** How prominent a button is. */
export const ButtonVariant = {
  /** The main action of a panel or page. */
  PRIMARY: 'primary',
  /** Other actions. */
  SECONDARY: 'secondary',
  /** Small actions without a frame, such as zoom controls. */
  GHOST: 'ghost',
} as const;
export type ButtonVariant = (typeof ButtonVariant)[keyof typeof ButtonVariant];

/** What a notice tells the user: how work is going, or what went wrong. */
export const NoticeKind = {
  STATUS: 'status',
  PROBLEM: 'problem',
} as const;
export type NoticeKind = (typeof NoticeKind)[keyof typeof NoticeKind];

/**
 * The Teletext colours a badge can take. Blue is left out: as text on the dark
 * background, it's too dark to read.
 */
export const BadgeTone = {
  RED: 'red',
  GREEN: 'green',
  YELLOW: 'yellow',
  MAGENTA: 'magenta',
  CYAN: 'cyan',
} as const;
export type BadgeTone = (typeof BadgeTone)[keyof typeof BadgeTone];

/** The ARIA role each kind of notice is announced with. */
export const NOTICE_ROLE = {
  [NoticeKind.STATUS]: 'status',
  [NoticeKind.PROBLEM]: 'alert',
} as const satisfies Record<NoticeKind, AriaRole>;

/** Keyboard keys the components respond to, as `KeyboardEvent.key` names them. */
export const Key = {
  ESCAPE: 'Escape',
} as const;

/** DOM events the components listen for on the whole document. */
export const DocumentEvent = {
  POINTER_DOWN: 'pointerdown',
} as const;

/** The zoom levels the image viewer steps through, as scale factors. */
export const ZOOM_STEPS = [0.1, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 6, 8, 12, 16] as const;

/** One image pixel per screen pixel. */
export const ACTUAL_SIZE = 1;

/** How close two scales must be to count as the same, to absorb rounding. */
export const SCALE_TOLERANCE = 1e-6;

/** Opacities run from fully see-through to solid. */
export const MIN_OPACITY = 0;
export const MAX_OPACITY = 1;

/** How far the onion skin slider moves the opacity in one step: 1%. */
export const OPACITY_STEP = 0.01;

/** How much of the newer image an onion skin shows when it's switched on: half. */
export const ONION_SKIN_START = 0.5;

/** How the clock shows the date, as in "Mon 30 Nov", in the user's language. */
export const CLOCK_DATE_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
};

/** How the clock shows the time, as in "18:42:07": 24-hour, to the second. */
export const CLOCK_TIME_FORMAT: Intl.DateTimeFormatOptions = {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
};

export const MILLISECONDS_PER_SECOND = 1000;
