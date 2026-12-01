import type { ApiStatus } from '../lib/api';

const LABELS: Record<ApiStatus, string> = {
  checking: 'Comprobando API…',
  online: 'API en línea',
  offline: 'API no detectada',
};

export function StatusPill({ status }: { status: ApiStatus }): React.JSX.Element {
  return (
    <span className={`pill pill-${status}`} role="status">
      <span className="pill-dot" aria-hidden="true" />
      {LABELS[status]}
    </span>
  );
}
