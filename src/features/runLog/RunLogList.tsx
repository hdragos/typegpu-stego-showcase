import { useAppSelector } from '../../app/hooks';
import { classNames } from '../../components/classNames';
import { BACKEND_LABEL, RUN_TIME_FORMAT, RunField } from '../../constants/runLog';
import type { RunLog } from './runLog';
import { RunSummary } from './RunSummary';
import { selectRuns } from './runLogSlice';
import styles from './RunLogList.module.css';

const timeFormat = new Intl.DateTimeFormat(undefined, RUN_TIME_FORMAT);

/** The backend has a column of its own, so the summary leaves it out. */
const OMITTED_FIELDS: readonly RunField[] = [RunField.BACKEND];

/** Every run the log keeps, the latest first: when it started, its backend, and the rest. */
export function RunLogList() {
  const runs = useAppSelector(selectRuns);
  if (runs.length === 0) {
    return (
      <p className={styles.empty}>
        No runs yet. Encode or decode an image, and each run shows up here.
      </p>
    );
  }
  return (
    <ol className={styles.list}>
      {runs.map((run) => (
        <RunRow key={run.id} run={run} />
      ))}
    </ol>
  );
}

function RunRow({ run }: { readonly run: RunLog }) {
  const startedAt = new Date(run.startedAt);
  return (
    <li className={styles.run}>
      <time className={styles.time} dateTime={startedAt.toISOString()}>
        {timeFormat.format(startedAt)}
      </time>
      {/* The class is named after the backend: `cpu` or `gpu`. */}
      <span className={classNames(styles.backend, styles[run.backend])}>
        {BACKEND_LABEL[run.backend]}
      </span>
      <RunSummary run={run} omit={OMITTED_FIELDS} />
    </li>
  );
}
