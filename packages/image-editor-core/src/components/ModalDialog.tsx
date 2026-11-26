import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { ReactNode } from 'react';

export interface ModalDialogProps {
  className?: string;
  labelledBy?: string;
  label?: string;
  describedBy?: string;
  /** Escape was pressed; the dialog stays open unless the handler closes it. */
  onCancel: () => void;
  children: ReactNode;
}

/**
 * A native modal `<dialog>`: the browser keeps the focus inside, makes the
 * page behind inert, and puts it above everything else on the page.
 */
const ModalDialog = forwardRef<HTMLDialogElement | null, ModalDialogProps>(
  function ModalDialog(
    { className, labelledBy, label, describedBy, onCancel, children },
    ref,
  ) {
    const dialog = useRef<HTMLDialogElement>(null);
    const cancel = useRef(onCancel);
    cancel.current = onCancel;
    useImperativeHandle(ref, () => dialog.current as HTMLDialogElement);

    useEffect(() => {
      const node = dialog.current;
      if (!node) return undefined;
      const opener = document.activeElement as HTMLElement | null;
      if (typeof node.showModal === 'function') {
        if (!node.open) node.showModal();
      } else node.setAttribute('open', '');
      const onNativeCancel = (event: Event) => {
        event.preventDefault();
        cancel.current();
      };
      node.addEventListener('cancel', onNativeCancel);
      return () => {
        node.removeEventListener('cancel', onNativeCancel);
        if (typeof node.close === 'function' && node.open) node.close();
        // Give the focus back to what opened the dialog.
        if (opener && document.contains(opener)) opener.focus();
      };
    }, []);

    return (
      <dialog
        ref={dialog}
        className={className}
        aria-labelledby={labelledBy}
        aria-label={label}
        aria-describedby={describedBy}
      >
        {children}
      </dialog>
    );
  },
);

export default ModalDialog;
