'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export interface UsePortalDataResult<T> {
  data: T | null;
  error: string | null;
  isLoading: boolean;
  reload: () => Promise<void>;
}

export function usePortalData<T>(path: string, enabled = true): UsePortalDataResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(enabled);
  const router = useRouter();

  const fetchData = useCallback(async () => {
    if (!enabled) {
      // A forbidden resource is never requested, so the console stays clean.
      setIsLoading(false);
      setData(null);
      setError(null);
      return;
    }
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(path, {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
      });

      const payload = await res.json();

      if (!res.ok || !payload.success) {
        setError(payload.message || 'Gagal memuat data.');
        setData(null);
        return;
      }

      setData(payload.data as T);
    } catch {
      setError('Terjadi kendala jaringan saat memuat data.');
      setData(null);
    } finally {
      setIsLoading(false);
    }
  }, [path, router]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, error, isLoading, reload: fetchData };
}