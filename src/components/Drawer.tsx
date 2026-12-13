import { useId, type MouseEvent, type ReactNode } from 'react';
import { Button } from './Button';
import { ButtonVariant } from './constants';
import { useModalDialog } from './useModalDialog';
import styles from './Drawer.module.css';

interface DrawerProps {
  readonly title: string;
  /** A line under the title, saying what the drawer shows. */
  readonly description?: string;
  readonly open: boolean;
  /** Called once the drawer closes: by its Close button, Escape, or a click beside it. */
  readonly onClose: () => void;
  readonly children: ReactNode;
}

/**
 * A panel that slides over the page from the right, the full height of the window. Like a
 * modal, it blocks the rest of the page while it's open, and keyboard focus moves into it
 * and back. Its body scrolls on its own.
 */
export function Drawer({ title, description, open, onClose, children }: DrawerProps) {
  const dialog = useModalDialog(open);
  const titleId = useId();
  const descriptionId = useId();

  // The drawer's content fills the dialog, so a click on the dialog itself is a click on
  // its backdrop, beside the drawer.
  function closeOnBackdrop(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) {
      event.currentTarget.close();
    }
  }

  return (
    <dialog
      ref={dialog}
      className={styles.drawer}
      aria-labelledby={titleId}
      aria-describedby={description === undefined ? undefined : descriptionId}
      onClose={onClose}
      onClick={closeOnBackdrop}
    >
      <div className={styles.content}>
        <div className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <Button variant={ButtonVariant.GHOST} onClick={() => dialog.current?.close()}>
            Close
          </Button>
          {description !== undefined && (
            <p id={descriptionId} className={styles.description}>
              {description}
            </p>
          )}
        </div>
        <div className={styles.body}>{children}</div>
      </div>
    </dialog>
  );
}
