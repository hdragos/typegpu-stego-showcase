import { useEffect, useState } from 'react';
import styles from './Clock.module.css';
import { CLOCK_DATE_FORMAT, CLOCK_TIME_FORMAT, MILLISECONDS_PER_SECOND } from './constants';

const dateFormat = new Intl.DateTimeFormat(undefined, CLOCK_DATE_FORMAT);
const timeFormat = new Intl.DateTimeFormat(undefined, CLOCK_TIME_FORMAT);

/** Today's date and the time, to the second. */
export function Clock() {
  const now = useNow();
  return (
    <time className={styles.clock} dateTime={now.toISOString()}>
      {dateFormat.format(now)} {timeFormat.format(now)}
    </time>
  );
}

/** The current time, updated as each second starts. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const untilNextSecond = MILLISECONDS_PER_SECOND - (now.getTime() % MILLISECONDS_PER_SECOND);
    const timer = setTimeout(() => setNow(new Date()), untilNextSecond);
    return () => clearTimeout(timer);
  }, [now]);
  return now;
}
