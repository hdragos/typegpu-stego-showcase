import { Fragment } from 'react';
import hidden from '../../components/visuallyHidden.module.css';
import { RunMark, RunPartSeparator } from '../../constants/runLog';
import { describeRun, type RunLog } from './runLog';
import styles from './RunSummary.module.css';

/** A run on one line: a mark for how it ended, then its parts, from `describeRun`. */
export function RunSummary({ run }: { readonly run: RunLog }) {
  const { succeeded } = run.outcome;
  return (
    <span className={styles.summary}>
      <span aria-hidden="true" className={succeeded ? styles.succeeded : styles.failed}>
        {succeeded ? RunMark.SUCCEEDED : RunMark.FAILED}{' '}
      </span>
      {describeRun(run).map((part, index) => (
        <Fragment key={index}>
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
