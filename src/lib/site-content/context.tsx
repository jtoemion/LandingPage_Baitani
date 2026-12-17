'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { defaultSiteContent, mergeSiteContent, type SiteContent, type SiteContentValue } from './content';

interface SiteContentContextType {
  values: SiteContent;
  isLoading: boolean;
  reload: () => Promise<void>;
}

const SiteContentContext = createContext<SiteContentContextType | undefined>(undefined);

export function SiteContentProvider({ children }: { children: React.ReactNode }) {
  const [values, setValues] = useState<SiteContent>(() => defaultSiteContent());
  const [isLoading, setIsLoading] = useState(true);

  const reload = React.useCallback(async () => {
    try {
      const res = await fetch('/api/site-content', { cache: 'no-store' });
      const payload = await res.json().catch(() => null);
      setValues(mergeSiteContent(payload?.data));
    } catch {
      setValues(defaultSiteContent());
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    setTimeout(() => void reload(), 0);
  }, [reload]);

  const value = useMemo(() => ({ values, isLoading, reload }), [values, isLoading, reload]);
  return <SiteContentContext.Provider value={value}>{children}</SiteContentContext.Provider>;
}

export function useSiteContent() {
  const context = useContext(SiteContentContext);
  if (!context) throw new Error('useSiteContent must be used within a SiteContentProvider');
  const get = <T = SiteContentValue,>(key: string): T => context.values[key] as T;
  return { ...context, get };
}
