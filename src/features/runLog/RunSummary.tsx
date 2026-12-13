import { Fragment } from 'react';
import hidden from '../../components/visuallyHidden.module.css';
import { RunMark, RunPartSeparator, type RunField } from '../../constants/runLog';
import { describeRun, type RunLog } from './runLog';
import styles from './RunSummary.module.css';

interface RunSummaryProps {
  readonly run: RunLog;
  /** Fields to leave out, such as one the view shows apart. */
  readonly omit?: readonly RunField[];
}

/** A run on one line: a mark for how it ended, then its parts, from `describeRun`. */
export function RunSummary({ run, omit = [] }: RunSummaryProps) {
  const { succeeded } = run.outcome;
  const parts = describeRun(run).filter((part) => !omit.includes(part.field));
  return (
    <span className={styles.summary}>
      <span aria-hidden="true" className={succeeded ? styles.succeeded : styles.failed}>
        {succeeded ? RunMark.SUCCEEDED : RunMark.FAILED}{' '}
      </span>
      {parts.map((part, index) => (
        <Fragment key={part.field}>
          {index > 0 && (
            <>
              <span aria-hidden="true" className={styles.separator}>
                {RunPartSeparator.SHOWN}
              </span>
              <span className={hidden.visuallyHidden}>{RunPartSeparator.SPOKEN}</span>
            </>
          )}
          <span className={styles[part.tone]}>{part.text}</span>
        </Fragment>
      ))}
    </span>
  );
}
