'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export type PortalRole = 'Gembala' | 'Sekretariat' | 'Guru' | 'Jemaat';

export interface PortalAuthUser {
  id: string;
  nama: string;
  role: PortalRole;
  no_whatsapp: string;
  kelas_asuhan?: string;
  title?: string;
}

interface PortalAuthContextType {
  user: PortalAuthUser | null;
  isLoadingAuth: boolean;
  login: (phone: string, pin: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
}

const STORAGE_KEY = 'gbi_baitani_portal_user';

const PortalAuthContext = createContext<PortalAuthContextType | undefined>(undefined);

export function PortalAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PortalAuthUser | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  useEffect(() => {
    const hydrate = () => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          setUser(JSON.parse(saved) as PortalAuthUser);
        }
      } catch {
        // Sesi rusak atau localStorage tidak tersedia — anggap belum masuk.
      }
      setIsLoadingAuth(false);
    };
    hydrate();
  }, []);

  const saveUserSession = (newUser: PortalAuthUser | null) => {
    setUser(newUser);
    try {
      if (newUser) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(newUser));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // localStorage tidak tersedia — sesi hanya berlaku di memori.
    }
  };

  const login = async (phone: string, pin: string): Promise<{ success: boolean; message?: string }> => {
    const cleanPhone = phone.replace(/\D/g, '');

    let res: Response;
    try {
      res = await fetch('/api/portal/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ no_whatsapp: cleanPhone, pin }),
      });
    } catch {
      return { success: false, message: 'Terjadi kendala jaringan saat autentikasi.' };
    }

    let payload: { success?: boolean; message?: string; user?: PortalAuthUser } = {};
    try {
      payload = await res.json();
    } catch {
      return { success: false, message: 'Terjadi kendala jaringan saat autentikasi.' };
    }

    if (!res.ok || !payload.success || !payload.user) {
      return { success: false, message: payload.message || 'Nomor WhatsApp atau PIN tidak cocok.' };
    }

    const { id, nama, role, no_whatsapp, kelas_asuhan, title } = payload.user;
    saveUserSession({ id, nama, role, no_whatsapp, kelas_asuhan, title });
    return { success: true };
  };

  const logout = () => {
    saveUserSession(null);
  };

  return (
    <PortalAuthContext.Provider value={{ user, isLoadingAuth, login, logout }}>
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
