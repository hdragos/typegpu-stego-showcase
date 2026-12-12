import { useAppSelector } from '../../app/hooks';
import { RunSummary } from './RunSummary';
import { selectRun } from './runLogSlice';
import styles from './RunStatus.module.css';

/**
 * A status line for the run that made what's on screen, such as an encoded image. It stays
 * empty without one, such as while the next run goes, and screen readers say it when it
 * changes.
 */
export function RunStatus({ runId }: { readonly runId: string | null }) {
  const run = useAppSelector((state) => selectRun(state, runId));
  return (
    <p role="status" className={styles.status}>
      {run !== null && <RunSummary run={run} />}
    </p>
  );
}
