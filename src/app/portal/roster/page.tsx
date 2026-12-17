'use client';

import React, { useState, useMemo, useCallback } from 'react';
import Image from 'next/image';
import { usePortalData } from '@/lib/portal/usePortalData';
import { usePortalAuth } from '@/context/PortalAuthContext';
import { WriteClaimModal } from '@/components/portal/WriteClaimModal';

// Actual backend payload: Array<{ id, tanggal_ibadah, waktu_ibadah, peran, nama_lengkap, kelas_kategorial, status_konfirmasi, waktu_konfirmasi }>
interface RosterRow {
  id: string;
  tanggal_ibadah: string;
  waktu_ibadah: string;
  peran: string;
  nama_lengkap: string;
  kelas_kategorial: string;
  status_konfirmasi: string;
  waktu_konfirmasi: string | null;
}

interface ClaimData {
  scope_key: string;
  scope_label: string;
  owner_id: string;
  owner_nama: string;
  owner_role: string;
  owner_whatsapp: string;
  claimed_at: string | number;
  expires_at: string | number;
}

function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export default function PortalRosterPage() {
  const { user } = usePortalAuth();
  const canConfirm = user?.role !== 'Jemaat';
  const [selectedClass, setSelectedClass] = useState('all');
  const [saveToast, setSaveToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Pending claim/write state
  const [pendingRosterId, setPendingRosterId] = useState<string | null>(null);
  const [pendingNewStatus, setPendingNewStatus] = useState<string | null>(null);
  const [pendingRow, setPendingRow] = useState<RosterRow | null>(null);
  const [claimConflict, setClaimConflict] = useState<ClaimData | null>(null);
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [claimTakenOver, setClaimTakenOver] = useState(false);
  const [takenOverBy, setTakenOverBy] = useState<string | null>(null);

  const { data: rosterRows, isLoading, error, reload } = usePortalData<RosterRow[]>('/api/portal/data/roster');

  const rows = useMemo((): RosterRow[] => rosterRows ?? [], [rosterRows]);

  // Class filter options derived from real kelas_kategorial values
  const classOptions = useMemo(
    () => [...new Set(rows.map((r) => r.kelas_kategorial))].sort(),
    [rows],
  );

  const filteredRows = useMemo(
    () => (selectedClass === 'all' ? rows : rows.filter((r) => r.kelas_kategorial === selectedClass)),
    [rows, selectedClass],
  );

  // Unique service schedule derived from real rows
  const schedule = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of rows) {
      const key = `${r.tanggal_ibadah}|${r.waktu_ibadah}`;
      if (!map.has(key)) map.set(key, `${r.tanggal_ibadah}|${r.waktu_ibadah}`);
    }
    return [...map.values()].sort();
  }, [rows]);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setSaveToast({ message, type });
    setTimeout(() => setSaveToast(null), 3500);
  }, []);

  const releaseClaim = useCallback(async (scope: string) => {
    try {
      await fetch('/api/portal/write/claim', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'release', scope }),
        keepalive: true,
      });
    } catch {
      // Ignore release errors
    }
  }, []);

  const doClaim = useCallback(async (scope: string, scopeLabel: string) => {
    const res = await fetch('/api/portal/write/claim', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ op: 'claim', scope, scope_label: scopeLabel }),
    });
    return res.json();
  }, []);

  const doTakeover = useCallback(async (scope: string, scopeLabel: string) => {
    const res = await fetch('/api/portal/write/claim', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ op: 'takeover', scope, scope_label: scopeLabel }),
    });
    return res.json();
  }, []);

  const doWriteRoster = useCallback(async (id: string, status: string) => {
    const res = await fetch('/api/portal/write/roster', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roster_id: id, status_konfirmasi: status }),
    });
    return res.json();
  }, []);

  const handleClaimConflict = useCallback(async (scope: string, scopeLabel: string, claim: ClaimData) => {
    setClaimConflict(claim);
    setShowClaimModal(true);
    // Do NOT releaseClaim here - the conflicting claim belongs to the other guru
    // Keep pending state while modal is open for takeover
  }, []);

  const toggleConfirmStatus = useCallback(async (id: string) => {
    const row = rows.find((r) => r.id === id);
    if (!row) return;

    const newStatus = row.status_konfirmasi === 'Hadir' ? 'Belum Konfirmasi' : 'Hadir';
    const scope = `roster:${id}`;
    const scopeLabel = `Roster ${row.nama_lengkap} · ${row.tanggal_ibadah}`;

    // Set pending state
    setPendingRosterId(id);
    setPendingNewStatus(newStatus);
    setPendingRow(row);

    // Step 1: Claim the scope
    const claimResult = await doClaim(scope, scopeLabel);
    
    if (claimResult.success) {
      // Step 2: Claim succeeded, do the write
      const writeResult = await doWriteRoster(id, newStatus);
      
      if (writeResult.success) {
        showToast(`Status ${newStatus} berhasil diperbarui`);
        await releaseClaim(scope);
        reload();
      } else if (writeResult.code && writeResult.code.startsWith('CLAIM_')) {
        // Write conflict - show modal with conflict claim
        if (writeResult.claim) {
          await handleClaimConflict(scope, scopeLabel, writeResult.claim);
        } else {
          showToast(`Klaim bentrok: ${writeResult.message || 'Unknown error'}`, 'error');
          await releaseClaim(scope);
        }
      } else {
        showToast(`Gagal: ${writeResult.message || 'Unknown error'}`, 'error');
        await releaseClaim(scope);
      }
    } else if (claimResult.code && claimResult.code.startsWith('CLAIM_')) {
      // Claim conflict - show modal with existing claim
      if (claimResult.claim) {
        await handleClaimConflict(scope, scopeLabel, claimResult.claim);
      } else {
        showToast(`Klaim bentrok: ${claimResult.message || 'Unknown error'}`, 'error');
        setPendingRosterId(null);
        setPendingNewStatus(null);
        setPendingRow(null);
      }
    } else {
      showToast(`Gagal klaim: ${claimResult.message || 'Unknown error'}`, 'error');
      setPendingRosterId(null);
      setPendingNewStatus(null);
      setPendingRow(null);
    }
  }, [rows, doClaim, doWriteRoster, releaseClaim, handleClaimConflict, reload, showToast]);

  const confirmedCount = filteredRows.filter((r) => r.status_konfirmasi === 'Hadir').length;
  const pendingCount = filteredRows.length - confirmedCount;

  // Loading skeleton
  if (isLoading) {
    return (
      <div className="flex flex-col w-full space-y-6">
        <div className="relative overflow-hidden rounded-2xl bg-white p-6 md:p-8 shadow-sm border border-[#eae1d9] animate-pulse">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="space-y-1 max-w-2xl">
              <div className="h-5 w-48 bg-[#eae1d9] rounded-full"></div>
              <div className="h-8 w-64 bg-[#eae1d9] rounded"></div>
              <div className="h-4 w-56 bg-[#eae1d9] rounded"></div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="h-10 w-32 bg-[#eae1d9] rounded-xl"></div>
              <div className="h-10 w-32 bg-[#eae1d9] rounded-xl"></div>
              <div className="h-10 w-32 bg-[#eae1d9] rounded-xl"></div>
            </div>
          </div>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-sm border border-[#eae1d9] animate-pulse">
          <div className="h-5 w-40 bg-[#eae1d9] rounded mb-3"></div>
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="p-3.5 rounded-xl bg-[#eae1d9] border border-[#eae1d9] h-14"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex flex-col w-full space-y-6">
        <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-[#eae1d9] flex flex-col items-center justify-center py-16">
          <span className="material-symbols-outlined text-[48px] text-[#807666]">error_outline</span>
          <p className="mt-4 font-body-sm text-sm text-[#665d52] text-center max-w-md">
            Gagal memuat data roster: {error}
          </p>
          <button
            onClick={reload}
            className="mt-4 px-4 py-2 rounded-xl bg-[#785600] text-white font-label-sm text-xs font-bold hover:bg-[#5a4000] transition-colors"
          >
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  const hasPending = !!pendingRosterId;
  const isPendingMine = hasPending && claimConflict === null;

  return (
    <div className="flex flex-col w-full space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-white p-6 md:p-8 shadow-sm border border-[#eae1d9]">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-1 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f6ece4] text-[#785600] font-label-sm text-xs font-bold w-fit shadow-xs border border-[#eae1d9]">
              <span className="material-symbols-outlined text-[16px]">groups</span>
              <span className="uppercase tracking-wider">Roster Pelayanan</span>
            </div>
            <h1 className="font-headline-lg text-2xl md:text-3xl text-[#1f1b16] font-bold tracking-tight">
              Daftar Pelayanan Ibadah Minggu
            </h1>
            <p className="font-body-md text-xs sm:text-sm text-[#665d52]">
              {canConfirm ? 'Kelola jadwal dan konfirmasi kehadiran pelayan per tanggal ibadah.' : 'Jadwal pelayanan per tanggal ibadah.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* Claim indicator */}
            {(claimConflict || hasPending) && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#fff8e8] text-[#785600] border border-[#f5e6b8] text-xs font-semibold animate-pulse">
                <span className="material-symbols-outlined text-[14px]">{isPendingMine ? 'edit' : claimConflict ? 'lock' : 'hourglass_empty'}</span>
                <span>
                  {claimConflict
                    ? `Dikunci oleh ${claimConflict.owner_nama}`
                    : isPendingMine
                    ? 'Sedang Anda tulis'
                    : 'Memeriksa klaim...'}
                </span>
              </span>
            )}
            <div className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#f6ece4] text-[#785600] font-label-sm text-xs">
              <span className="material-symbols-outlined text-[16px]">check_circle</span>
              <span>{confirmedCount} Konfirmasi</span>
            </div>
            <div className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#fff5f5] text-[#c0392b] font-label-sm text-xs">
              <span className="material-symbols-outlined text-[16px]">hourglass_empty</span>
              <span>{pendingCount} Belum/Tidak Hadir</span>
            </div>
            <button
              onClick={async () => { await reload(); showToast('Data roster diperbarui dari server', 'success'); }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#785600] text-white font-label-md text-xs font-bold shadow-sm hover:bg-[#5a4000] transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">refresh</span>
              <span>Sinkronkan</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start [&>div]:min-w-0">
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-2xl bg-white p-6 shadow-sm border border-[#eae1d9]">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <h2 className="font-headline-md text-lg text-[#1f1b16] font-semibold">
                Semua Penugasan ({filteredRows.length} baris)
              </h2>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] font-body-sm text-sm focus:outline-none focus:ring-2 focus:ring-[#785600]/20"
              >
                <option value="all">Semua Kelas</option>
                {classOptions.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="space-y-3">
              {filteredRows.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#665d52]">Belum ada data roster.</p>
              ) : (
                filteredRows.map((row) => (
                  <div
                    key={row.id}
                    data-testid="roster-row"
                    className="p-3.5 rounded-xl bg-white border border-[#eae1d9] flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-[#d2c5b2] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[#f6ece4] flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[20px] text-[#785600]">volunteer_activism</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-[#1f1b16] break-words">{row.nama_lengkap}</div>
                        <div className="text-xs text-[#665d52] break-words">
                          {row.peran} · {row.kelas_kategorial}
                        </div>
                        <div className="text-xs text-[#807666] break-words">
                          {formatDate(row.tanggal_ibadah)} · {row.waktu_ibadah} WIB
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {canConfirm ? (
                        <button
                          onClick={() => toggleConfirmStatus(row.id)}
                          disabled={hasPending && pendingRosterId !== row.id}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full font-label-sm text-xs font-bold transition-all ${
                            row.status_konfirmasi === 'Hadir'
                              ? 'bg-[#e8f5e9] text-[#388e3c] hover:bg-[#c8e6c9]'
                              : 'bg-[#fff5f5] text-[#c0392b] hover:bg-[#ffcdd2]'
                          } ${hasPending && pendingRosterId !== row.id ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            {row.status_konfirmasi === 'Hadir' ? 'check_circle' : 'hourglass_empty'}
                          </span>
                          {row.status_konfirmasi}
                        </button>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full font-label-sm text-xs font-bold ${
                            row.status_konfirmasi === 'Hadir'
                              ? 'bg-[#e8f5e9] text-[#388e3c]'
                              : 'bg-[#fff5f5] text-[#c0392b]'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[16px]">
                            {row.status_konfirmasi === 'Hadir' ? 'check_circle' : 'hourglass_empty'}
                          </span>
                          {row.status_konfirmasi}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl bg-white p-6 shadow-sm border border-[#eae1d9]">
            <h2 className="font-headline-md text-lg text-[#1f1b16] font-semibold mb-4">Jadwal Ibadah</h2>
            <div className="space-y-3">
              {schedule.length === 0 ? (
                <p className="text-sm text-[#665d52]">Belum ada jadwal.</p>
              ) : (
                schedule.map((key) => {
                  const [tanggal, waktu] = key.split('|');
                  return (
                    <div key={key} className="p-3 rounded-xl bg-[#fbf2ea] border border-[#eae1d9] flex items-center justify-between gap-3">
                      <div>
                        <div className="font-medium text-[#1f1b16]">{formatDate(tanggal)}</div>
                        <div className="text-sm text-[#665d52]">Ibadah — {waktu} WIB</div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm border border-[#eae1d9]">
            <h2 className="font-headline-md text-lg text-[#1f1b16] font-semibold mb-3">Statistik Konfirmasi</h2>
            <div className="space-y-2">
              <div className="flex items-center justify-between p-2 rounded-lg bg-[#fbf2ea]">
                <span className="text-sm text-[#665d52]">Total Penugasan</span>
                <span className="font-bold text-[#1f1b16]">{filteredRows.length}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-[#e8f5e9]">
                <span className="text-sm text-[#665d52]">Sudah Konfirmasi Hadir</span>
                <span className="font-bold text-[#388e3c]">{confirmedCount}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-[#fff5f5]">
                <span className="text-sm text-[#665d52]">Belum/Tidak Hadir</span>
                <span className="font-bold text-[#c0392b]">{pendingCount}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-[#fbf2ea]">
                <span className="text-sm text-[#665d52]">Persentase Hadir</span>
                <span className="font-bold text-[#785600]">
                  {filteredRows.length > 0 ? Math.round((confirmedCount / filteredRows.length) * 100) : 0}%
                  <span className="ml-1 text-xs font-normal text-[#807666]">({confirmedCount}/{filteredRows.length})</span>
                </span>
              </div>
            </div>
          </div>

          <div className="relative rounded-2xl overflow-hidden shadow-sm border border-[#eae1d9] h-40">
            <Image
              src="/images/ibadah/ibadah-raya.jpeg"
              alt="Ruang Ibadah GBI Baitani Sukabumi"
              fill
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1f1b16]/90 via-[#1f1b16]/30 to-transparent flex items-end p-4">
              <div className="text-white">
                <span className="text-[10px] font-bold uppercase tracking-wider block text-[#ffdea5]">
                  Ruang Ibadah Utama
                </span>
                <span className="text-xs font-bold">GBI Baitani Sukabumi — Siap Menyambut Jemaat</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {saveToast && (
        <div className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-lg text-white font-label-sm text-sm animate-slide-up ${
          saveToast.type === 'success' ? 'bg-[#388e3c]' : 'bg-[#c0392b]'
        }`}>
          {saveToast.message}
        </div>
      )}

      {/* Claim Conflict Modal */}
      {showClaimModal && (
        <WriteClaimModal
          claim={claimConflict}
          isTakenOver={claimTakenOver}
          takenOverBy={takenOverBy}
          onContact={() => {
            if (claimConflict?.owner_whatsapp) {
              const phone = (claimConflict.owner_whatsapp || '').replace(/\D/g, '');
              const waPhone = phone.startsWith('62') ? phone : phone.startsWith('0') ? '62' + phone.slice(1) : '62' + phone;
              window.open(`https://wa.me/${waPhone}?text=Halo%20${encodeURIComponent(claimConflict.owner_nama)}%2C%20saya%20ingin%20mengubah%20status%20roster%20${encodeURIComponent(claimConflict.scope_label)}.%20Bisa%20diberi%20akses%3F`, '_blank');
            }
          }}
          onTakeover={async () => {
            if (!pendingRosterId || !pendingRow) return;
            const scope = `roster:${pendingRosterId}`;
            const scopeLabel = `Roster ${pendingRow.nama_lengkap} · ${pendingRow.tanggal_ibadah}`;
            const result = await doTakeover(scope, scopeLabel);
            if (result.success) {
              setClaimTakenOver(true);
              setTakenOverBy('Anda');
              // Retry the pending write
              const writeResult = await doWriteRoster(pendingRosterId, pendingNewStatus || '');
              if (writeResult.success) {
                showToast(`Status ${pendingNewStatus} berhasil diperbarui`);
                await releaseClaim(scope);
                reload();
                // Clear pending states on success
                setShowClaimModal(false);
                setClaimTakenOver(false);
                setTakenOverBy(null);
                setPendingRosterId(null);
                setPendingNewStatus(null);
                setPendingRow(null);
                setClaimConflict(null);
              } else if (writeResult.code && writeResult.code.startsWith('CLAIM_')) {
                if (writeResult.claim) {
                  setClaimConflict(writeResult.claim);
                  setClaimTakenOver(false);
                  setTakenOverBy(null);
                } else {
                  showToast(`Klaim bentrok: ${writeResult.message || 'Unknown error'}`, 'error');
                  await releaseClaim(scope);
                  setShowClaimModal(false);
                  setClaimTakenOver(false);
                  setTakenOverBy(null);
                  setPendingRosterId(null);
                  setPendingNewStatus(null);
                  setPendingRow(null);
                  setClaimConflict(null);
                }
              } else {
                showToast(`Gagal: ${writeResult.message || 'Unknown error'}`, 'error');
                await releaseClaim(scope);
                setShowClaimModal(false);
                setClaimTakenOver(false);
                setTakenOverBy(null);
                setPendingRosterId(null);
                setPendingNewStatus(null);
                setPendingRow(null);
                setClaimConflict(null);
              }
            } else if (result.code && result.code.startsWith('CLAIM_') && result.claim) {
              setClaimConflict(result.claim);
            } else {
              showToast(`Gagal ambil alih: ${result.message || 'Unknown error'}`, 'error');
            }
          }}
          onClose={() => {
            const scope = pendingRosterId ? `roster:${pendingRosterId}` : null;
            // Only release claim if we own it (after successful takeover)
            if (scope && claimTakenOver) {
              releaseClaim(scope);
            }
            setShowClaimModal(false);
            setClaimTakenOver(false);
            setTakenOverBy(null);
            setPendingRosterId(null);
            setPendingNewStatus(null);
            setPendingRow(null);
            setClaimConflict(null);
          }}
        />
      )}
    </div>
  );
}