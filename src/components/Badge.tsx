import { classNames } from './classNames';
import type { BadgeTone } from './constants';
import styles from './Badge.module.css';
import hidden from './visuallyHidden.module.css';

interface BadgeProps {
  readonly tone: BadgeTone;
  /** The short text shown, such as "GPU". */
  readonly label: string;
  /** What the label means, in full: read out to screen readers, and shown on hover. */
  readonly description: string;
}

/** A short, outlined label in one of the Teletext colours, such as a status beside a title. */
export function Badge({ tone, label, description }: BadgeProps) {
  return (
    <span className={classNames(styles.badge, styles[tone])} title={description}>
      <span aria-hidden="true">{label}</span>
      <span className={hidden.visuallyHidden}>{description}</span>
    </span>
  );
}
