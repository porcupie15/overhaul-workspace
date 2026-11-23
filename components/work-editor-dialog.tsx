'use client';

import {useEffect, useId, useRef, type ReactNode} from 'react';

type WorkEditorDialogProps = {
  title: string;
  error: string;
  busy: boolean;
  onCancel: () => void;
  children: ReactNode;
};

export default function WorkEditorDialog({title, error, busy, onCancel, children}: WorkEditorDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="modal work-editor-dialog"
      aria-labelledby={titleId}
      onCancel={event => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
    >
      <h2 id={titleId}>{title}</h2>
      {error && <div className="alert error" role="alert">{error}</div>}
      {children}
    </dialog>
  );
}
