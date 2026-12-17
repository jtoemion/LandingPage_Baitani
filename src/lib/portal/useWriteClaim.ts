'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { usePortalAuth } from '@/context/PortalAuthContext';

export interface ClaimData {
  scope_key: string;
  scope_label: string;
  owner_id: string;
  owner_nama: string;
  owner_role: string;
  owner_whatsapp: string;
  claimed_at: string | number;
  expires_at: number;
}

export interface GetClaimResponse {
  scope_key: string;
  active: boolean;
  claim: ClaimData | null;
}

export interface ClaimResponse {
  success: boolean;
  data?: unknown;
  code?: string;
  message?: string;
  claim?: ClaimData;
}

interface UseWriteClaimOptions {
  scope: string;
  scopeLabel: string;
  enabled?: boolean;
}

interface UseWriteClaimReturn {
  claim: ClaimData | null;
  isMine: boolean;
  conflict: ClaimData | null;
  loading: boolean;
  refresh: () => Promise<void>;
  claimNow: (scopeOverride?: string, scopeLabelOverride?: string) => Promise<ClaimResponse>;
  takeover: () => Promise<ClaimResponse>;
  release: () => Promise<ClaimResponse>;
  applyConflict: (claim: ClaimData) => void;
}

const HEARTBEAT_INTERVAL_MS = 30000; // 30 seconds
const CLAIM_CONFLICT_CODES = ['CLAIM_REQUIRED', 'CLAIM_CONFLICT', 'CLAIM_EXPIRED', 'CLAIM_LOST'];

function normalizeClaimData(data: unknown): ClaimData | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  const claimedAt = d.claimed_at;
  const expiresAt = d.expires_at;
  return {
    scope_key: String(d.scope_key ?? ''),
    scope_label: String(d.scope_label ?? ''),
    owner_id: String(d.owner_id ?? ''),
    owner_nama: String(d.owner_nama ?? ''),
    owner_role: String(d.owner_role ?? ''),
    owner_whatsapp: String(d.owner_whatsapp ?? ''),
    claimed_at: (typeof claimedAt === 'string' || typeof claimedAt === 'number') ? claimedAt : 0,
    expires_at: typeof expiresAt === 'number' ? expiresAt : 0,
  };
}

export function useWriteClaim({
  scope,
  scopeLabel,
  enabled = true,
}: UseWriteClaimOptions): UseWriteClaimReturn {
  const { user } = usePortalAuth();
  const [claim, setClaim] = useState<ClaimData | null>(null);
  const [isMine, setIsMine] = useState(false);
  const [conflict, setConflict] = useState<ClaimData | null>(null);
  const [loading, setLoading] = useState(false);

  const currentScopeRef = useRef(scope);
  const currentScopeLabelRef = useRef(scopeLabel);
  const ownedScopeRef = useRef<string | null>(null);
  const heartbeatRef = useRef<NodeJS.Timeout | null>(null);
  const isMountedRef = useRef(true);
  const isHeartbeatingRef = useRef(false);

  // Update refs when scope changes
  useEffect(() => {
    currentScopeRef.current = scope;
    currentScopeLabelRef.current = scopeLabel;
  }, [scope, scopeLabel]);

  const fetchClaim = useCallback(async (): Promise<GetClaimResponse | null> => {
    if (!enabled || !user) return null;
    try {
      const res = await fetch(`/api/portal/data/claim?scope=${encodeURIComponent(scope)}`, {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data.success ? data.data : null;
    } catch {
      return null;
    }
  }, [enabled, user, scope]);

  const postClaim = useCallback(async (
    op: 'claim' | 'heartbeat' | 'release' | 'takeover',
    scopeOverride?: string,
    scopeLabelOverride?: string
  ): Promise<ClaimResponse> => {
    if (!user) return { success: false, code: 'ACTOR_REQUIRED', message: 'Actor required' };
    try {
      const res = await fetch('/api/portal/write/claim', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          op,
          scope: scopeOverride ?? currentScopeRef.current,
          scope_label: op === 'claim' ? (scopeLabelOverride ?? currentScopeLabelRef.current) : undefined,
        }),
      });
      const data = await res.json();
      return data;
    } catch {
      return { success: false, code: 'NETWORK_ERROR', message: 'Kesalahan jaringan' };
    }
  }, [user]);

  const refresh = useCallback(async () => {
    const data = await fetchClaim();
    if (!isMountedRef.current) return;
    if (data && data.active && data.claim) {
      const c = data.claim;
      setClaim(c);
      const mine = c.owner_id === user?.id;
      setIsMine(mine);
      setConflict(mine ? null : c);
    } else {
      setClaim(null);
      setIsMine(false);
      setConflict(null);
    }
  }, [fetchClaim, user?.id]);

  const claimNow = useCallback(async (scopeOverride?: string, scopeLabelOverride?: string) => {
    const result = await postClaim('claim', scopeOverride, scopeLabelOverride);
    if (result.success) {
      await refresh();
    }
    return result;
  }, [postClaim, refresh]);

  const takeover = useCallback(async () => {
    const result = await postClaim('takeover');
    if (result.success) {
      await refresh();
    }
    return result;
  }, [postClaim, refresh]);

  const release = useCallback(async (scopeToRelease?: string) => {
    const scopeKey = scopeToRelease ?? currentScopeRef.current;
    if (!scopeKey) return { success: true };
    try {
      const res = await fetch('/api/portal/write/claim', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'release', scope: scopeKey }),
        keepalive: true,
      });
      const data = await res.json().catch(() => ({ success: true }));
      if (ownedScopeRef.current === scopeKey) {
        ownedScopeRef.current = null;
      }
      return data;
    } catch {
      if (ownedScopeRef.current === scopeKey) {
        ownedScopeRef.current = null;
      }
      return { success: true };
    }
  }, []);

  const applyConflict = useCallback((claimData: ClaimData) => {
    setClaim(claimData);
    setIsMine(false);
    setConflict(claimData);
  }, []);

  const startHeartbeat = useCallback(() => {
    if (heartbeatRef.current) return;
    isHeartbeatingRef.current = true;
    heartbeatRef.current = setInterval(async () => {
      if (!isMountedRef.current || !isHeartbeatingRef.current) return;
      const res = await postClaim('heartbeat');
      if (!res.success && res.code && CLAIM_CONFLICT_CODES.includes(res.code)) {
        // Claim lost/expired/conflict - refresh to get latest state
        await refresh();
      }
    }, HEARTBEAT_INTERVAL_MS);
  }, [postClaim, refresh]);

  const stopHeartbeat = useCallback(() => {
    isHeartbeatingRef.current = false;
    if (heartbeatRef.current) {
      clearInterval(heartbeatRef.current);
      heartbeatRef.current = null;
    }
  }, []);

  // Main effect: scope change, enabled, user
  useEffect(() => {
    const prevOwnedScope = ownedScopeRef.current;
    
    if (!enabled || !user) {
      setClaim(null);
      setIsMine(false);
      setConflict(null);
      stopHeartbeat();
      // Release previously owned scope if enabled/user changed
      if (prevOwnedScope) {
        fetch('/api/portal/write/claim', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ op: 'release', scope: prevOwnedScope }),
          keepalive: true,
        });
        ownedScopeRef.current = null;
      }
      return;
    }

    isMountedRef.current = true;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      const data = await fetchClaim();
      if (cancelled || !isMountedRef.current) return;

      if (data && data.active && data.claim) {
        const c = data.claim;
        setClaim(c);
        const mine = c.owner_id === user.id;
        setIsMine(mine);
        setConflict(mine ? null : c);
        if (mine) {
          ownedScopeRef.current = currentScopeRef.current;
          startHeartbeat();
        } else {
          stopHeartbeat();
        }
      } else {
        // No active claim - try to claim
        setClaim(null);
        setIsMine(false);
        setConflict(null);
        const result = await postClaim('claim');
        if (!cancelled && isMountedRef.current && result.success) {
          ownedScopeRef.current = currentScopeRef.current;
          await refresh();
        }
      }
      setLoading(false);
    };

    load();

    return () => {
      cancelled = true;
      stopHeartbeat();
      // Release owned scope on scope change (cleanup runs before next effect execution)
      const owned = ownedScopeRef.current;
      if (owned && owned !== prevOwnedScope) {
        fetch('/api/portal/write/claim', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ op: 'release', scope: owned }),
          keepalive: true,
        });
        ownedScopeRef.current = null;
      }
    };
  }, [enabled, user, scope, scopeLabel, fetchClaim, postClaim, refresh, startHeartbeat, stopHeartbeat]);

  // Unmount release (only if we still own a scope)
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      stopHeartbeat();
      const owned = ownedScopeRef.current;
      if (owned && user) {
        fetch('/api/portal/write/claim', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ op: 'release', scope: owned }),
          keepalive: true,
        });
        ownedScopeRef.current = null;
      }
    };
  }, [user, stopHeartbeat]);

  return {
    claim,
    isMine,
    conflict,
    loading,
    refresh,
    claimNow,
    takeover,
    release,
    applyConflict,
  };
}