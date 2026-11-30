import type { ReactNode } from 'react';
import { classNames } from './classNames';
import styles from './DescriptionList.module.css';

export interface Description {
  /** Unique within its list. */
  readonly term: string;
  readonly details: ReactNode;
  /** A class for the row, such as one that sets its term's colour. */
  readonly className?: string;
}

/** Terms and their details, such as settings and their values, one pair per row. */
export function DescriptionList({ items }: { readonly items: readonly Description[] }) {
  return (
    <dl className={styles.list}>
      {items.map((item) => (
        <div key={item.term} className={classNames(styles.item, item.className)}>
          <dt className={styles.term}>{item.term}</dt>
          <dd className={styles.details}>{item.details}</dd>
        </div>
      ))}
    </dl>
  );
}
