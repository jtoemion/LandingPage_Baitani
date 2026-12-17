'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { usePortalData } from '@/lib/portal/usePortalData';
import { usePortalAuth } from '@/context/PortalAuthContext';

interface AuditRow {
  id: string;
  timestamp: string;
  actor_id: string;
  actor_nama: string;
  actor_role: string;
  action: string;
  detail: string;
  ip?: string;
}

interface ClaimRow {
  scope_key: string;
  scope_label: string;
  owner_id: string;
  owner_nama: string;
  owner_role: string;
  owner_whatsapp: string;
  claimed_at: string | number;
  expires_at: number;
  active: boolean;
}

type AuditAction = 'all' | 'create' | 'update' | 'delete' | 'login' | 'logout' | 'claim' | 'release' | 'heartbeat';

export default function PortalAuditPage() {
  const { user } = usePortalAuth();
  const [filterAction, setFilterAction] = useState<AuditAction>('all');
  const [filterActor, setFilterActor] = useState<string>('');
  const [dateRange, setDateRange] = useState<{ from: string; to: string }>({ from: '', to: '' });
  const [page, setPage] = useState(1);
  const pageSize = 50;

  const { data: auditData, isLoading: auditLoading, error: auditError, reload: reloadAudit } = usePortalData<AuditRow[]>('/api/portal/manage?entity=audit&limit=200');
  const { data: claimsData, isLoading: claimsLoading, error: claimsError, reload: reloadClaims } = usePortalData<ClaimRow[]>('/api/portal/manage?entity=claims');

  const filteredAudit = useMemo(() => {
    if (!auditData) return [];
    return auditData.filter(row => {
      if (filterAction !== 'all' && !row.action.toLowerCase().includes(filterAction)) return false;
      if (filterActor && !row.actor_nama.toLowerCase().includes(filterActor.toLowerCase())) return false;
      if (dateRange.from) {
        const rowDate = new Date(row.timestamp).toISOString().split('T')[0];
        if (rowDate < dateRange.from) return false;
      }
      if (dateRange.to) {
        const rowDate = new Date(row.timestamp).toISOString().split('T')[0];
        if (rowDate > dateRange.to) return false;
      }
      return true;
    });
  }, [auditData, filterAction, filterActor, dateRange]);

  const paginatedAudit = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredAudit.slice(start, start + pageSize);
  }, [filteredAudit, page]);

  const totalPages = Math.ceil(filteredAudit.length / pageSize) || 1;

  const handleExportCsv = useCallback(() => {
    if (!filteredAudit.length) return;
    const headers = ['ID', 'Waktu', 'Aktor ID', 'Aktor Nama', 'Aktor Role', 'Aksi', 'Detail', 'IP'];
    const rows = filteredAudit.map(row => [
      row.id,
      new Date(row.timestamp).toLocaleString('id-ID'),
      row.actor_id,
      row.actor_nama,
      row.actor_role,
      row.action,
      row.detail,
      row.ip || '—',
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [filteredAudit]);

  const getActionBadge = (action: string) => {
    const base = 'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium';
    switch (action.toLowerCase()) {
      case 'create': return `${base} bg-green-100 text-green-800`;
      case 'update': return `${base} bg-blue-100 text-blue-800`;
      case 'delete': return `${base} bg-red-100 text-red-800`;
      case 'login': return `${base} bg-indigo-100 text-indigo-800`;
      case 'logout': return `${base} bg-gray-100 text-gray-800`;
      case 'claim': return `${base} bg-amber-100 text-amber-800`;
      case 'release': return `${base} bg-orange-100 text-orange-800`;
      case 'heartbeat': return `${base} bg-purple-100 text-purple-800`;
      default: return `${base} bg-gray-100 text-gray-800`;
    }
  };

  const formatClaimTime = (ts: string | number) => {
    const num = typeof ts === 'string' ? Number(ts) : ts;
    if (isNaN(num)) return '—';
    const ms = num > 1e12 ? num : num * 1000;
    const d = new Date(ms);
    return isNaN(d.getTime()) ? '—' : d.toLocaleString('id-ID');
  };

  const activeTab = useState<'audit' | 'claims'>('audit')[0];
  const setActiveTab = useState<'audit' | 'claims'>('audit')[1];

  return (
    <div className="min-h-screen bg-[#fff8f3] text-[#1f1b16] font-body-md antialiased">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-[#1f1b16]">Audit & Klaim</h1>
          <p className="text-[#6b5b4d] mt-1">Riwayat aktivitas sistem dan status klaim tulis</p>
        </div>

        <div className="bg-white rounded-xl border border-[#e8dfd4] shadow-sm overflow-hidden">
          <div className="border-b border-[#e8dfd4]">
            <nav className="flex -mb-px" aria-label="Tabs">
              <button
                onClick={() => setActiveTab('audit')}
                className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'audit' ? 'border-[#c8a97e] text-[#c8a97e]' : 'border-transparent text-[#6b5b4d] hover:text-[#1f1b16] hover:border-[#e8dfd4]'}`}
              >
                Audit Log
              </button>
              <button
                onClick={() => setActiveTab('claims')}
                className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'claims' ? 'border-[#c8a97e] text-[#c8a97e]' : 'border-transparent text-[#6b5b4d] hover:text-[#1f1b16] hover:border-[#e8dfd4]'}`}
              >
                Klaim Aktif
              </button>
            </nav>
          </div>

          {activeTab === 'audit' && (
            <div className="p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Filter Aksi</label>
                  <select
                    value={filterAction}
                    onChange={e => { setFilterAction(e.target.value as AuditAction); setPage(1); }}
                    className="w-full sm:w-48 px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                  >
                    <option value="all">Semua Aksi</option>
                    <option value="create">Create</option>
                    <option value="update">Update</option>
                    <option value="delete">Delete</option>
                    <option value="login">Login</option>
                    <option value="logout">Logout</option>
                    <option value="claim">Claim</option>
                    <option value="release">Release</option>
                    <option value="heartbeat">Heartbeat</option>
                  </select>
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Filter Aktor</label>
                  <input
                    type="text"
                    value={filterActor}
                    onChange={e => { setFilterActor(e.target.value); setPage(1); }}
                    placeholder="Nama aktor..."
                    className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Tanggal Mulai</label>
                  <input
                    type="date"
                    value={dateRange.from}
                    onChange={e => { setDateRange({ ...dateRange, from: e.target.value }); setPage(1); }}
                    className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium text-[#6b5b4d] mb-1">Tanggal Akhir</label>
                  <input
                    type="date"
                    value={dateRange.to}
                    onChange={e => { setDateRange({ ...dateRange, to: e.target.value }); setPage(1); }}
                    className="w-full px-3 py-2 border border-[#e8dfd4] rounded-lg bg-white text-[#1f1b16] focus:outline-none focus:ring-2 focus:ring-[#c8a97e] focus:border-transparent"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    onClick={handleExportCsv}
                    disabled={!filteredAudit.length}
                    className="px-4 py-2 bg-[#c8a97e] text-white rounded-lg hover:bg-[#b8986e] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                    Export CSV
                  </button>
                </div>
              </div>

              {auditLoading && (
                <div className="flex justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#c8a97e]" aria-label="Loading"></div>
                </div>
              )}

              {auditError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  {auditError}
                </div>
              )}

              {!auditLoading && !auditError && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-[#faf7f3] text-left text-[#6b5b4d]">
                        <th className="px-4 py-3 font-medium">ID</th>
                        <th className="px-4 py-3 font-medium">Waktu</th>
                        <th className="px-4 py-3 font-medium">Aktor</th>
                        <th className="px-4 py-3 font-medium">Role</th>
                        <th className="px-4 py-3 font-medium">Aksi</th>
                        <th className="px-4 py-3 font-medium">Detail</th>
                        <th className="px-4 py-3 font-medium">IP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e8dfd4]">
                      {paginatedAudit.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-8 text-center text-[#6b5b4d]">Tidak ada data audit</td>
                        </tr>
                      ) : (
                        paginatedAudit.map(row => (
                          <tr key={row.id} className="hover:bg-[#faf7f3]">
                            <td className="px-4 py-3 font-mono text-xs text-[#6b5b4d]">{row.id}</td>
                            <td className="px-4 py-3 whitespace-nowrap">{new Date(row.timestamp).toLocaleString('id-ID')}</td>
                            <td className="px-4 py-3">{row.actor_nama}</td>
                            <td className="px-4 py-3">
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-[#e8dfd4] text-[#6b5b4d]">{row.actor_role}</span>
                            </td>
                            <td className="px-4 py-3">
                              <span className={getActionBadge(row.action)}>{row.action}</span>
                            </td>
                            <td className="px-4 py-3 text-[#6b5b4d] max-w-xs truncate">{row.detail}</td>
                            <td className="px-4 py-3 text-[#6b5b4d] font-mono text-xs">{row.ip || '—'}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {!auditLoading && !auditError && totalPages > 1 && (
                <div className="flex justify-center items-center gap-2 mt-6">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-3 py-1 border border-[#e8dfd4] rounded-lg text-sm text-[#6b5b4d] hover:bg-[#faf7f3] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Sebelumnya
                  </button>
                  <span className="text-sm text-[#6b5b4d]">Halaman {page} dari {totalPages}</span>
                  <button
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="px-3 py-1 border border-[#e8dfd4] rounded-lg text-sm text-[#6b5b4d] hover:bg-[#faf7f3] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Selanjutnya
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'claims' && (
            <div className="p-4 sm:p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-medium text-[#1f1b16]">Klaim Tulisan Aktif</h2>
                <button
                  onClick={reloadClaims}
                  disabled={claimsLoading}
                  className="px-3 py-1.5 border border-[#e8dfd4] rounded-lg text-sm text-[#6b5b4d] hover:bg-[#faf7f3] disabled:opacity-50"
                >
                  Refresh
                </button>
              </div>

              {claimsLoading && (
                <div className="flex justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#c8a97e]" aria-label="Loading"></div>
                </div>
              )}

              {claimsError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  {claimsError}
                </div>
              )}

              {!claimsLoading && !claimsError && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-[#faf7f3] text-left text-[#6b5b4d]">
                        <th className="px-4 py-3 font-medium">Scope</th>
                        <th className="px-4 py-3 font-medium">Label</th>
                        <th className="px-4 py-3 font-medium">Pemilik</th>
                        <th className="px-4 py-3 font-medium">Role</th>
                        <th className="px-4 py-3 font-medium">Diambil</th>
                        <th className="px-4 py-3 font-medium">Kadaluarsa</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e8dfd4]">
                      {claimsData?.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-8 text-center text-[#6b5b4d]">Tidak ada klaim aktif</td>
                        </tr>
                      ) : (
                        claimsData?.filter(c => c.active).map(claim => (
                          <tr key={claim.scope_key} className="hover:bg-[#faf7f3]">
                            <td className="px-4 py-3 font-mono text-xs text-[#6b5b4d]">{claim.scope_key}</td>
                            <td className="px-4 py-3">{claim.scope_label}</td>
                            <td className="px-4 py-3">{claim.owner_nama}</td>
                            <td className="px-4 py-3">
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-[#e8dfd4] text-[#6b5b4d]">{claim.owner_role}</span>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">{formatClaimTime(claim.claimed_at)}</td>
                            <td className="px-4 py-3 whitespace-nowrap">{formatClaimTime(claim.expires_at)}</td>
                            <td className="px-4 py-3">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">Aktif</span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}