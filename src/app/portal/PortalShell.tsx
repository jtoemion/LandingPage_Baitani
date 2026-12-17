'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { usePortalAuth } from '@/context/PortalAuthContext';

const emptySubscribe = () => () => {};

// Role gating map per CONTRACT.md
const ROLE_GATES: Record<string, string[]> = {
  '/portal': ['Gembala', 'Sekretariat', 'Guru', 'Jemaat'],
  '/portal/presensi': ['Gembala', 'Sekretariat', 'Guru'],
  '/portal/pastoral': ['Gembala', 'Sekretariat', 'Guru'],
  '/portal/doa': ['Gembala'],
  '/portal/kirim-doa': ['Gembala', 'Sekretariat', 'Guru', 'Jemaat'],
  '/portal/roster': ['Gembala', 'Sekretariat', 'Guru', 'Jemaat'],
  '/portal/sensus': ['Gembala', 'Sekretariat'],
  '/portal/persembahan': ['Gembala', 'Sekretariat', 'Guru'],
  '/portal/konten': ['Sekretariat'],
  '/portal/kelola': ['Sekretariat'],
  '/portal/akun': ['Sekretariat'],
  '/portal/audit': ['Gembala', 'Sekretariat'],
  '/portal/kelas': ['Gembala', 'Sekretariat'],
  '/portal/notifikasi': ['Gembala', 'Sekretariat'],
  '/portal/data': ['Sekretariat'],
};

function canAccess(path: string, role?: string): boolean {
  const allowed = ROLE_GATES[path];
  if (!allowed) return true;
  if (!role) return false;
  return allowed.includes(role);
}

function hasAnyDashboardAccess(role?: string): boolean {
  return canAccess('/portal', role) || canAccess('/portal/presensi', role) || canAccess('/portal/pastoral', role) || canAccess('/portal/doa', role) || canAccess('/portal/roster', role) || canAccess('/portal/sensus', role) || canAccess('/portal/persembahan', role) || canAccess('/portal/audit', role) || canAccess('/portal/kelas', role) || canAccess('/portal/notifikasi', role) || canAccess('/portal/data', role);
}

export default function PortalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoadingAuth, logout } = usePortalAuth();
  const [searchQuery, setSearchQuery] = useState('');

  // Hydration-safe client detection (canonical React 18/19 pattern)
  const isClient = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  // Is login page
  const isLoginPage = pathname === '/portal/login';

const navLinks = [
    { label: 'Dasbor', href: '/portal', exact: true },
    { label: 'Rekap Presensi 11 Kelas', href: '/portal/presensi' },
    { label: 'Pastoral & Ulang Tahun', href: '/portal/pastoral' },
    { label: 'Pokok Doa Syafaat', href: '/portal/doa' },
    { label: 'Kirim Doa', href: '/portal/kirim-doa' },
    { label: 'Roster Pelayanan', href: '/portal/roster' },
    { label: 'Master Jemaat', href: '/portal/sensus' },
    { label: 'Audit & Klaim', href: '/portal/audit' },
    { label: 'Kelas & Guru', href: '/portal/kelas' },
    { label: 'Persembahan & Kas', href: '/portal/persembahan' },
    { label: 'Notifikasi WA', href: '/portal/notifikasi' },
    { label: 'Data & Backup', href: '/portal/data' },
    { label: 'Konten Landing Page', href: '/portal/konten' },
    { label: 'Kelola Konten Jemaat', href: '/portal/kelola' },
    { label: 'Kelola Akun', href: '/portal/akun' },
  ];

  // Filter nav links based on user role
  const visibleNavLinks = navLinks.filter((item) => canAccess(item.href, user?.role));

  // Protect portal routes: if not logged in, redirect to login page after client mount
  React.useEffect(() => {
    if (isClient && !isLoginPage && !isLoadingAuth && !user) {
      router.replace('/portal/login');
    }
    // Client-side role guard for direct URL access
    if (isClient && !isLoginPage && user && !canAccess(pathname, user.role)) {
      router.replace('/portal');
    }
  }, [isClient, isLoginPage, isLoadingAuth, user, pathname, router]);


  if (isLoginPage) {
    return <>{children}</>;
  }

  // Consistent SSR & Hydration loading view (eliminates hydration mismatch)
  if (!isClient || isLoadingAuth || !user) {
    return (
      <div className="min-h-screen bg-[#fff8f3] text-[#1f1b16] font-body-md antialiased flex items-center justify-center">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="w-12 h-12 border-3 border-[#eae1d9] border-t-[#785600] rounded-full animate-spin" />
          <p className="font-body-sm text-sm text-[#665d52]">Memuat Portal Penggembalaan...</p>
        </div>
      </div>
    );
  }

  if (!canAccess(pathname, user.role)) return null;

  // Role guard: user has no access to any portal page
  if (!hasAnyDashboardAccess(user.role)) {
    return (
      <div className="min-h-screen bg-[#fff8f3] text-[#1f1b16] font-body-md antialiased flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8 md:p-12 shadow-sm border border-[#eae1d9] text-center max-w-md mx-4">
          <span className="material-symbols-outlined text-[48px] text-[#807666]">lock</span>
          <h2 className="mt-4 font-headline-md text-xl font-bold text-[#1f1b16]">
            Akses Tidak Diizinkan
          </h2>
          <p className="mt-2 font-body-sm text-sm text-[#665d52]">
            Peran akun ini tidak berhak membuka halaman tersebut.
          </p>
          <p className="mt-1 font-body-sm text-xs text-[#807666]">
            Peran Anda: <span className="font-bold">{user?.role}</span>
          </p>
          <Link
            href="/portal/login"
            onClick={logout}
            className="mt-6 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#785600] text-white font-label-sm text-xs font-bold hover:bg-[#5a4000] transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">logout</span>
            <span>Keluar &amp; Ganti Akun</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[#fff8f3] text-[#1f1b16] font-body-md antialiased flex flex-col">
      {/* Top Global Navigation Header */}
      <header className="relative z-50 bg-[#ffffff]/95 backdrop-blur-md shadow-[0_2px_12px_rgba(60,45,20,0.06)] border-b border-[#eae1d9]">
        {/* Row 1: Brand, Search, Role switcher, User chip */}
        <div className="min-h-20 w-full px-4 sm:px-8 py-2 flex items-center gap-4 max-w-7xl mx-auto">
          <div className="flex items-center gap-4 min-w-0 flex-1">
            <Link href="/portal" className="flex items-center gap-3 group min-h-[44px] min-w-0">
              <div className="relative w-9 h-9 rounded-full overflow-hidden border border-[#d2c5b2] bg-white shadow-xs group-hover:scale-105 transition-transform flex-shrink-0">
                <Image
                  src="/images/logo/logo-baitani.jpeg"
                  alt="Logo GBI Baitani Sukabumi"
                  fill
                  className="object-cover"
                  sizes="36px"
                />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-headline-sm text-[16px] sm:text-[18px] text-[#785600] leading-tight tracking-tight font-bold break-words">
                  GBI BAITANI SUKABUMI
                </span>
                <span className="hidden sm:block font-label-sm text-[12px] text-[#665d52] font-medium tracking-wide break-words">
                  Portal Penggembalaan &amp; Sekretariat
                </span>
              </div>
            </Link>

            <div className="hidden xl:flex items-center gap-2 px-3 py-1 rounded-full bg-[#ebded0]/70 text-[#211b12]">
              <span className="w-2 h-2 rounded-full bg-[#785600] animate-pulse"></span>
              <span className="font-label-sm text-[12px] font-medium">
                Portal Jemaat — data mengikuti peran akun ini
              </span>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {/* Quick search input */}
            <div className="relative hidden lg:block w-64 flex-shrink-0">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#807666] text-[18px]">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari data jemaat..."
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[#fbf2ea] text-[#1f1b16] placeholder:text-[#807666] text-xs focus:outline-none focus:ring-2 focus:ring-[#785600]/40 transition-all border border-transparent focus:border-[#d2c5b2]"
              />
            </div>

            {/* Back to public website button */}
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#665d52] hover:bg-[#f6ece4] hover:text-[#1f1b16] transition-colors min-h-[44px] flex-shrink-0"
              title="Ke Halaman Web Utama"
            >
              <span className="material-symbols-outlined text-[16px]">public</span>
              <span className="hidden md:inline">Web Jemaat</span>
            </Link>

            {/* Notification bell */}
            <button
              type="button"
              className="relative p-2 rounded-lg text-[#4e4637] hover:bg-[#f6ece4] transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center"
              aria-label="Notifikasi"
            >
              <span className="material-symbols-outlined text-[20px]">notifications</span>
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#785600] border-2 border-white"></span>
            </button>

            {/* User Chip */}
            <div className="flex items-center gap-1.5 py-1 px-1.5 rounded-full bg-[#fbf2ea] border border-[#d2c5b2]/60">
              <div className="w-6 h-6 rounded-full bg-[#785600] text-white font-bold flex items-center justify-center text-[12px] shadow-xs">
                {user?.nama ? user.nama.slice(0, 2).toUpperCase() : 'PK'}
              </div>
              <div className="hidden sm:flex flex-col">
                <span className="font-label-md text-xs text-[#1f1b16] font-semibold leading-tight max-w-[130px] break-words">
                  {user?.nama}
                </span>
                <span className="text-[12px] text-[#785600] font-medium leading-none">
                  {user?.title || user?.role}
                </span>
              </div>
            </div>

            {/* Logout */}
            <Link
              href="/portal/login"
              onClick={logout}
              className="p-2 rounded-full text-[#665d52] hover:bg-[#f6ece4] hover:text-rose-700 transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center"
              title="Keluar Akun"
              aria-label="Keluar Akun"
            >
              <span className="material-symbols-outlined text-[16px]">logout</span>
            </Link>
        </div>
        </div>

        {/* Row 2: Sub-nav Tabs */}
        <div className="w-full px-4 sm:px-8 py-1 bg-[#fbf2ea]/90 border-t border-[#eae1d9] flex items-center justify-between max-w-7xl mx-auto">
          <nav className="flex flex-1 min-w-0 flex-wrap items-center gap-1.5" aria-label="Portal Navigation">
            {visibleNavLinks.map((item) => {
              const isActive = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`px-4 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all min-h-[44px] flex items-center ${
                    isActive
                      ? 'bg-[#785600] text-white shadow-sm font-bold'
                      : 'text-[#4e4637] hover:bg-[#eae1d9] hover:text-[#1f1b16]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden xl:flex shrink-0 items-center gap-1.5 pl-4 font-label-sm text-xs text-[#665d52]">
            <span className="material-symbols-outlined text-[16px] text-[#785600]">verified_user</span>
            <span className="font-semibold">Gabungan Gereja Baptis Indonesia (GGBI)</span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main id="main-content" className="w-full pb-16 flex-1 max-w-7xl mx-auto px-4 sm:px-8">
        <React.Fragment key={user.role}>{children}</React.Fragment>
      </main>

      {/* Verified Baptist Portal Footer */}
      <footer className="w-full bg-[#fbf2ea] border-t border-[#eae1d9] py-8 text-xs text-[#665d52]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-headline-sm text-sm text-[#785600] font-bold">
              GBI Baitani Sukabumi
            </span>
            <span className="text-[#d2c5b2]">—</span>
            <span className="font-medium text-[#1f1b16]">
              Gereja Baptis Indonesia Baitani Sukabumi
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs font-bold uppercase tracking-wider text-[#665d52]">
            <span>© 2026 GGBI</span>
            <span className="text-[#d2c5b2]">•</span>
            <span>Portal v1.0.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
