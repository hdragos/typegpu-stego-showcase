import { useEffect, useRef, type RefObject } from 'react';

/**
 * A ref for a `<dialog>` that's shown as a modal while `open` is true, and closed when it
 * turns false. Only showModal() makes a dialog modal: the `open` attribute would show it
 * without blocking the page.
 */
export function useModalDialog(open: boolean): RefObject<HTMLDialogElement | null> {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (element === null) {
      return;
    }
    if (open && !element.open) {
      element.showModal();
    } else if (!open && element.open) {
      element.close();
    }
  }, [open]);
  return dialog;
}
