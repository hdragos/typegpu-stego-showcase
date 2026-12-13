import { useState } from 'react';
import { useAppSelector } from '../../app/hooks';
import { Button } from '../../components/Button';
import { ButtonVariant } from '../../components/constants';
import { Drawer } from '../../components/Drawer';
import { MAX_RUN_LOGS } from '../../constants/runLog';
import { RunLogList } from './RunLogList';
import { selectRuns } from './runLogSlice';
import styles from './RunLogButton.module.css';

/** The toolbar's Run log button, with how many runs the log keeps, and the drawer it opens. */
export function RunLogButton() {
  const [open, setOpen] = useState(false);
  const runCount = useAppSelector((state) => selectRuns(state).length);
  return (
    <>
      <Button variant={ButtonVariant.GHOST} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        Run log <span className={styles.count}>{runCount}</span>
      </Button>
      <Drawer
        title="Run log"
        description={`Each encode and decode since the page loaded, the latest first, up to ${MAX_RUN_LOGS}. The library picks the CPU or the GPU for each, by the image's size.`}
        open={open}
        onClose={() => setOpen(false)}
      >
        <RunLogList />
      </Drawer>
    </>
  );
}
