'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { toLocalWhatsapp } from '@/lib/portal/phone';

export type PortalRole = 'Gembala' | 'Sekretariat' | 'Guru' | 'Jemaat';

export interface PortalAuthUser {
  id: string;
  nama: string;
  role: PortalRole;
  no_whatsapp: string;
  kelas_asuhan?: string;
  title?: string;
}

export interface FamilyMember {
  id: string;
  nama: string;
  role: PortalRole;
  no_whatsapp: string;
  kelas_asuhan?: string;
  title?: string;
}

interface PortalAuthContextType {
  user: PortalAuthUser | null;
  familyMembers: FamilyMember[];
  isLoadingAuth: boolean;
  login: (phone: string, pin: string) => Promise<{ success: boolean; message?: string; status?: number }>;
  logout: () => void;
}

const PortalAuthContext = createContext<PortalAuthContextType | undefined>(undefined);

export function PortalAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PortalAuthUser | null>(null);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  useEffect(() => {
    const hydrate = async () => {
      try {
        const res = await fetch('/api/portal/session', {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store',
        });

        if (res.ok) {
          const payload = await res.json();
          if (payload.success && payload.user) {
            const { id, nama, role, no_whatsapp, kelas_asuhan, title } = payload.user;
            setUser({ id, nama, role, no_whatsapp, kelas_asuhan, title });
            if (payload.familyMembers) {
              setFamilyMembers(payload.familyMembers);
            }
          }
          // payload.success === false means logged out — stay unauthenticated
        }
      } catch {
        // Network error — remain unauthenticated
      } finally {
        setIsLoadingAuth(false);
      }
    };
    hydrate();
  }, []);

  const login = async (phone: string, pin: string): Promise<{ success: boolean; message?: string; status?: number }> => {
    const cleanPhone = toLocalWhatsapp(phone);

    let res: Response;
    try {
      res = await fetch('/api/portal/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ no_whatsapp: cleanPhone, pin }),
      });
    } catch {
      return { success: false, message: 'Terjadi kendala jaringan saat autentikasi.', status: 0 };
    }

    let payload: { success?: boolean; message?: string; user?: PortalAuthUser; familyMembers?: FamilyMember[] } = {};
    try {
      payload = await res.json();
    } catch {
      return { success: false, message: 'Terjadi kendala jaringan saat autentikasi.', status: res.status };
    }

    if (!res.ok || !payload.success || !payload.user) {
      return { success: false, message: payload.message || 'Nomor WhatsApp atau PIN tidak cocok.', status: res.status };
    }

    const { id, nama, role, no_whatsapp, kelas_asuhan, title } = payload.user;
    setUser({ id, nama, role, no_whatsapp, kelas_asuhan, title });
    if (payload.familyMembers) {
      setFamilyMembers(payload.familyMembers);
    }
    return { success: true, status: res.status };
  };

  const logout = async () => {
    try {
      await fetch('/api/portal/logout', {
        method: 'POST',
        credentials: 'same-origin',
      });
    } catch {
      // Ignore network errors on logout
    }
    setUser(null);
    setFamilyMembers([]);
    // Clean up old localStorage key if it exists (harmless no-op)
    try {
      localStorage.removeItem('gbi_baitani_portal_user');
    } catch {
      // localStorage unavailable
    }
  };

  return (
    <PortalAuthContext.Provider value={{ user, familyMembers, isLoadingAuth, login, logout }}>
      {children}
    </PortalAuthContext.Provider>
  );
}

export function usePortalAuth() {
  const context = useContext(PortalAuthContext);
  if (!context) {
    throw new Error('usePortalAuth must be used within a PortalAuthProvider');
  }
  return context;
}
