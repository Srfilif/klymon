import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Alert, Button } from './primitives';

interface ModalProps {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
}

/** Native <dialog>: focus trap, Esc to close and inert background come from the platform. */
export function Modal({ title, description, onClose, children }: ModalProps): React.JSX.Element {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog ref={ref} className="modal" aria-labelledby={titleId} onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === ref.current) onClose(); }}>
      <div className="modal-box">
        <h2 id={titleId}>{title}</h2>
        {description ? <p className="muted">{description}</p> : null}
        {children}
      </div>
    </dialog>
  );
}

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
  children?: ReactNode;
  /** Disables the confirm button until the extra fields are valid. */
  canConfirm?: boolean;
}

export function ConfirmDialog({ title, description, confirmLabel, danger, busy, error, onConfirm, onClose, children, canConfirm = true }: ConfirmDialogProps): React.JSX.Element {
  return (
    <Modal title={title} description={description} onClose={onClose}>
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault();
          if (canConfirm && !busy) onConfirm();
        }}
      >
        {children}
        {error ? <Alert tone="danger">{error}</Alert> : null}
        <div className="modal-actions">
          <Button onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button type="submit" variant={danger ? 'danger' : 'primary'} loading={busy} disabled={!canConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
