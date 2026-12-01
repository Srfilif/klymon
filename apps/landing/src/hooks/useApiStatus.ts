import { useEffect, useState } from 'react';
import { checkApiStatus, type ApiStatus } from '../lib/api';

export function useApiStatus(): ApiStatus {
  const [status, setStatus] = useState<ApiStatus>('checking');
  useEffect(() => {
    let cancelled = false;
    void checkApiStatus().then((result) => {
      if (!cancelled) setStatus(result);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return status;
}
