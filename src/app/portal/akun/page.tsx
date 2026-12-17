'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { usePortalData } from '@/lib/portal/usePortalData';
import { usePortalAuth } from '@/context/PortalAuthContext';
import { canManageWrite } from '@/lib/portal/manage';
interface User {
  id: string;
  no_whatsapp: string;
  nama: string;
  role: 'Gembala' | 'Sekretariat' | 'Guru' | 'Jemaat';
  kelas_asuhan: string;
  is_active: boolean;
  last_login: string;
}

interface UserStats {
  total: number;
  active: number;
  inactive: number;
  byRole: Record<string, number>;
}

type OpType = 'create' | 'resetPin' | 'setActive' | 'generateFromJemaat' | 'update' | 'delete' | 'bulkReset' | 'revoke';

interface FormState {
  mode: 'create' | 'resetPin' | 'setActive' | 'update' | 'delete' | 'bulkReset' | 'revoke';
  userId?: string;
  userName?: string;
  isActive?: boolean;
  values: {
    nama: string;
    no_whatsapp: string;
    role: 'Gembala' | 'Sekretariat' | 'Guru' | 'Jemaat';
    kelas_asuhan: string;
    pin: string;
    new_pin: string;
  };
}

const ROLE_OPTIONS = [
  { value: 'Jemaat' as const, label: 'Jemaat' },
  { value: 'Guru' as const, label: 'Guru' },
  { value: 'Sekretariat' as const, label: 'Sekretariat' },
  { value: 'Gembala' as const, label: 'Gembala' },
] as const;

const STATUS_OPTIONS = [
  { value: 'all', label: 'Semua' },
  { value: 'active', label: 'Aktif' },
  { value: 'inactive', label: 'Nonaktif' },
] as const;
export default function PortalAkunPage() {
  const { user: currentUser } = usePortalAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [form, setForm] = useState<FormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [generateConfirm, setGenerateConfirm] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const rowsPerPage = 10;

  const { data: users, isLoading, error, reload } = usePortalData<User[]>('/api/portal/data/users');

  const stats = useMemo((): UserStats => {
    if (!users) return { total: 0, active: 0, inactive: 0, byRole: {} };
    const byRole: Record<string, number> = {};
    let active = 0;
    let inactive = 0;
    for (const u of users) {
      byRole[u.role] = (byRole[u.role] || 0) + 1;
      if (u.is_active) active++;
      else inactive++;
    }
    return { total: users.length, active, inactive, byRole };
  }, [users]);

  const filteredUsers = useMemo(() => {
    if (!users) return [];
    return users.filter((u) => {
      const matchesSearch =
        u.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.no_whatsapp.includes(searchQuery) ||
        u.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (u.kelas_asuhan && u.kelas_asuhan.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesRole = selectedRole === 'all' || u.role === selectedRole;
      const matchesStatus =
        selectedStatus === 'all' ||
        (selectedStatus === 'active' && u.is_active) ||
        (selectedStatus === 'inactive' && !u.is_active);
      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchQuery, selectedRole, selectedStatus]);

  const rolesPresent = useMemo(() => {
    if (!users) return ['all'];
    const roles = new Set(users.map((u) => u.role));
    return ['all', ...Array.from(roles).sort()];
  }, [users]);

  const totalPages = Math.ceil(filteredUsers.length / rowsPerPage) || 1;
  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredUsers.slice(start, start + rowsPerPage);
  }, [filteredUsers, currentPage]);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const canWriteUsers = currentUser ? canManageWrite(currentUser.role, 'users:update') : false;
  const canDeleteUsers = currentUser ? canManageWrite(currentUser.role, 'users:delete') : false;
  const canBulkReset = currentUser ? canManageWrite(currentUser.role, 'users:bulkReset') : false;
  const canRevoke = currentUser ? canManageWrite(currentUser.role, 'users:revoke') : false;

  const openCreateModal = () => {
    setForm({
      mode: 'create',
      values: { nama: '', no_whatsapp: '', role: 'Jemaat', kelas_asuhan: '', pin: '', new_pin: '' },
    });
  };

  const openEditModal = (user: User) => {
    setForm({
      mode: 'update',
      userId: user.id,
      userName: user.nama,
      values: { nama: user.nama, no_whatsapp: user.no_whatsapp, role: user.role, kelas_asuhan: user.kelas_asuhan, pin: '', new_pin: '' },
    });
  };

  const openResetPinModal = (user: User) => {
    setForm({
      mode: 'resetPin',
      userId: user.id,
      userName: user.nama,
      values: { nama: '', no_whatsapp: '', role: 'Jemaat', kelas_asuhan: '', pin: '', new_pin: '' },
    });
  };

  const openSetActiveModal = (user: User) => {
    setForm({
      mode: 'setActive',
      userId: user.id,
      userName: user.nama,
      isActive: !user.is_active,
      values: { nama: '', no_whatsapp: '', role: 'Jemaat', kelas_asuhan: '', pin: '', new_pin: '' },
    });
  };

  const openDeleteModal = (user: User) => {
    setForm({
      mode: 'delete',
      userId: user.id,
      userName: user.nama,
      values: { nama: '', no_whatsapp: '', role: 'Jemaat', kelas_asuhan: '', pin: '', new_pin: '' },
    });
  };

  const openRevokeModal = (user: User) => {
    setForm({
      mode: 'revoke',
      userId: user.id,
      userName: user.nama,
      values: { nama: '', no_whatsapp: '', role: 'Jemaat', kelas_asuhan: '', pin: '', new_pin: '' },
    });
  };

  const openBulkResetModal = () => {
    setForm({
      mode: 'bulkReset',
      values: { nama: '', no_whatsapp: '', role: 'Jemaat', kelas_asuhan: '', pin: '', new_pin: '' },
    });
  };

  const closeForm = () => setForm(null);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === paginatedUsers.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(paginatedUsers.map((u) => u.id)));
    }
  };

  const clearSelection = () => setSelectedIds(new Set());
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form || !currentUser) return;

    let entity = 'users';
    let op: OpType;
    let payload: Record<string, unknown> = { entity, op: form.mode };
    let successMessage = '';

    if (form.mode === 'create') {
      if (!canWriteUsers) {
        notify('Anda tidak memiliki izin untuk membuat akun.', 'error');
        return;
      }
      if (!form.values.nama.trim() || !form.values.no_whatsapp.trim() || !form.values.pin.trim()) {
        notify('Nama, Nomor WhatsApp, dan PIN wajib diisi.', 'error');
        return;
      }
      if (!/^\d{6}$/.test(form.values.pin)) {
        notify('PIN harus 6 digit angka.', 'error');
        return;
      }
      op = 'create';
      payload = {
        entity,
        op,
        nama: form.values.nama.trim(),
        no_whatsapp: form.values.no_whatsapp.trim(),
        role: form.values.role,
        kelas_asuhan: form.values.kelas_asuhan.trim(),
        pin: form.values.pin.trim(),
      };
      successMessage = 'Akun berhasil dibuat.';
    } else if (form.mode === 'update') {
      if (!canWriteUsers) {
        notify('Anda tidak memiliki izin untuk mengedit akun.', 'error');
        return;
      }
      if (!form.values.nama.trim() || !form.values.no_whatsapp.trim()) {
        notify('Nama dan Nomor WhatsApp wajib diisi.', 'error');
        return;
      }
      op = 'update';
      payload = {
        entity,
        op,
        id: form.userId,
        nama: form.values.nama.trim(),
        no_whatsapp: form.values.no_whatsapp.trim(),
        role: form.values.role,
        kelas_asuhan: form.values.kelas_asuhan.trim(),
      };
      successMessage = `Akun ${form.userName} berhasil diperbarui.`;
    } else if (form.mode === 'resetPin') {
      if (!canWriteUsers) {
        notify('Anda tidak memiliki izin untuk reset PIN.', 'error');
        return;
      }
      if (!form.values.new_pin.trim()) {
        notify('PIN baru wajib diisi.', 'error');
        return;
      }
      if (!/^\d{6}$/.test(form.values.new_pin)) {
        notify('PIN harus 6 digit angka.', 'error');
        return;
      }
      op = 'resetPin';
      payload = { entity, op, user_id: form.userId, new_pin: form.values.new_pin.trim() };
      successMessage = `PIN untuk ${form.userName} berhasil direset.`;
    } else if (form.mode === 'setActive') {
      if (!canWriteUsers) {
        notify('Anda tidak memiliki izin untuk mengubah status akun.', 'error');
        return;
      }
      op = 'setActive';
      payload = { entity, op, user_id: form.userId, is_active: form.isActive };
      successMessage = `Akun ${form.userName} berhasil ${form.isActive ? 'diaktifkan' : 'dinonaktifkan'}.`;
    } else if (form.mode === 'delete') {
      if (!canDeleteUsers) {
        notify('Anda tidak memiliki izin untuk menghapus akun.', 'error');
        return;
      }
      if (form.userId === currentUser.id) {
        notify('Tidak bisa menghapus akun sendiri.', 'error');
        return;
      }
      op = 'delete';
      payload = { entity, op, id: form.userId };
      successMessage = `Akun ${form.userName} berhasil dihapus.`;
    } else if (form.mode === 'revoke') {
      if (!canRevoke) {
        notify('Anda tidak memiliki izin untuk revoke sesi.', 'error');
        return;
      }
      if (form.userId === currentUser.id) {
        notify('Tidak bisa revoke sesi sendiri.', 'error');
        return;
      }
      op = 'revoke';
      payload = { entity, op, id: form.userId };
      successMessage = `Sesi untuk ${form.userName} berhasil di-revoke.`;
    } else if (form.mode === 'bulkReset') {
      if (!canBulkReset) {
        notify('Anda tidak memiliki izin untuk bulk reset PIN.', 'error');
        return;
      }
      if (selectedIds.size === 0) {
        notify('Pilih minimal satu akun untuk bulk reset.', 'error');
        return;
      }
      op = 'bulkReset';
      payload = { entity, op, ids: Array.from(selectedIds) };
      successMessage = `PIN untuk ${selectedIds.size} akun berhasil direset ke DOB (ddmmyy).`;
    } else {
      return;
    }

    setSaving(true);
    try {
      const isLegacyOp = form.mode === 'create' || form.mode === 'resetPin' || form.mode === 'setActive';
      const endpoint = isLegacyOp ? '/api/portal/write/users' : '/api/portal/manage';
      let requestBody: Record<string, unknown>;
      if (isLegacyOp) {
        requestBody = { ...payload };
        delete requestBody.entity;
      } else {
        requestBody = { ...payload, entity: 'users', op: `users:${op}` };
      }
      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });
      const result = await res.json().catch(() => null);
      if (res.ok && result?.success) {
        notify(successMessage);
        closeForm();
        clearSelection();
        await reload();
      } else {
        notify(result?.error || result?.message || `Gagal (HTTP ${res.status}).`, 'error');
      }
    } catch {
      notify('Kesalahan jaringan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateFromJemaat = async () => {
    setGenerateConfirm(false);
    setSaving(true);
    try {
      const res = await fetch('/api/portal/write/users', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'generateFromJemaat' }),
      });
      const result = await res.json().catch(() => null);
      if (res.ok && result?.success) {
        const d = result.data;
        notify(
          `Generate selesai: ${d.created} dibuat, ${d.skippedExisting} sudah ada, ${d.skippedNoPhone} tanpa nomor, ${d.skippedDuplicatePhone} duplikat.`
        );
        await reload();
      } else {
        notify(result?.message || `Gagal generate (HTTP ${res.status}).`, 'error');
      }
    } catch {
      notify('Kesalahan jaringan saat generate.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const formatLastLogin = (iso: string) => {
    if (!iso) return '-';
    try {
      return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Jakarta',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  const maskPhone = (phone: string) => {
    if (phone.length <= 6) return phone;
    return phone.slice(0, 3) + '****' + phone.slice(-3);
  };

  // Loading skeleton
  if (isLoading) {
    return (
      <div className="flex flex-col w-full space-y-4">
        <div className="h-8 rounded-xl bg-white border border-[#eae1d9] animate-pulse w-1/3" />
        <div className="grid gap-4 md:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 rounded-xl bg-white border border-[#eae1d9] animate-pulse" />
          ))}
        </div>
        <div className="h-64 rounded-xl bg-white border border-[#eae1d9] animate-pulse" />
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="rounded-2xl bg-white border border-[#eae1d9] p-6 text-sm text-[#c0392b]">
        Gagal memuat data akun: {error}
        <button
          type="button"
          onClick={reload}
          className="ml-4 px-3 py-1.5 rounded-lg border border-[#785600] text-[#785600] text-xs font-semibold hover:bg-[#fbf2ea]"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full space-y-6 pb-24">
      {/* Header */}
      <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-[#eae1d9] flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 text-[#785600] font-label-sm text-xs font-bold">
            <span className="material-symbols-outlined text-[16px]">manage_accounts</span>
            <span className="tracking-widest uppercase">Kelola Akun</span>
          </div>
          <h1 className="font-headline-lg text-2xl md:text-3xl text-[#1f1b16] font-bold tracking-tight">Manajemen Akun Jemaat</h1>
          <p className="mt-1 text-xs sm:text-sm text-[#665d52]">Tambah, edit, reset PIN, aktifkan/nonaktifkan, revoke sesi, bulk reset PIN, dan generate akun dari data jemaat.</p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button type="button" onClick={openCreateModal} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#785600] text-white text-xs font-bold hover:bg-[#986d00] disabled:opacity-40" disabled={saving || !canWriteUsers}>
            <span className="material-symbols-outlined text-[16px]">person_add</span> Tambah Akun
          </button>
          <button
            type="button"
            onClick={() => setGenerateConfirm(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#d2c5b2] text-[#665d52] text-xs font-semibold hover:border-[#785600] disabled:opacity-40"
            disabled={saving || !canWriteUsers}
          >
            <span className="material-symbols-outlined text-[16px]">auto_awesome</span> Generate dari Jemaat
          </button>
          {selectedIds.size > 0 && canBulkReset && (
            <button
              type="button"
              onClick={openBulkResetModal}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#f6ece4] text-[#785600] text-xs font-bold hover:bg-[#eae1d9] disabled:opacity-40 border border-[#d2c5b2]"
              disabled={saving}
            >
              <span className="material-symbols-outlined text-[16px]">key</span> Reset PIN Massal (DOB) ({selectedIds.size})
            </button>
          )}
        </div>
      </section>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#eae1d9]">
          <div className="text-[11px] font-bold text-[#807666] tracking-widest uppercase">Total Akun</div>
          <div className="mt-2 font-headline-lg text-3xl text-[#1f1b16] font-bold">{stats.total}</div>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#eae1d9]">
          <div className="text-[11px] font-bold text-[#807666] tracking-widest uppercase">Aktif</div>
          <div className="mt-2 font-headline-lg text-3xl text-emerald-700 font-bold">{stats.active}</div>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#eae1d9]">
          <div className="text-[11px] font-bold text-[#807666] tracking-widest uppercase">Nonaktif</div>
          <div className="mt-2 font-headline-lg text-3xl text-rose-700 font-bold">{stats.inactive}</div>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#eae1d9]">
          <div className="text-[11px] font-bold text-[#807666] tracking-widest uppercase">Per Role</div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
            {Object.entries(stats.byRole).map(([role, count]) => (
              <span key={role} className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#fbf2ea] text-[#785600] font-semibold">
                {role} {count}
              </span>
            ))}
            {Object.keys(stats.byRole).length === 0 && <span className="text-[#807666]">-</span>}
          </div>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className={`rounded-xl px-4 py-3 text-xs font-semibold ${toast.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'}`}>
          {toast.message}
        </div>
      )}

      {/* Filters */}
      <section className="bg-white rounded-2xl p-5 shadow-sm border border-[#eae1d9] space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#807666] text-[18px]">search</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              placeholder="Cari nama, nomor WA, role, kelas..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-xs focus:outline-none focus:ring-1 focus:ring-[#785600]"
            />
          </div>
          <select
            value={selectedRole}
            onChange={(e) => { setSelectedRole(e.target.value); setCurrentPage(1); }}
            className="w-full sm:w-40 px-4 py-2.5 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-xs focus:outline-none focus:ring-1 focus:ring-[#785600]"
          >
            {rolesPresent.map((r) => (
              <option key={r} value={r}>{r === 'all' ? 'Semua Role' : r}</option>
            ))}
          </select>
          <select
            value={selectedStatus}
            onChange={(e) => { setSelectedStatus(e.target.value); setCurrentPage(1); }}
            className="w-full sm:w-36 px-4 py-2.5 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-xs focus:outline-none focus:ring-1 focus:ring-[#785600]"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
        <div className="text-[11px] text-[#807666]">
          Menampilkan {paginatedUsers.length} dari {filteredUsers.length} akun {searchQuery || selectedRole !== 'all' || selectedStatus !== 'all' ? `(difilter)` : ''}
        </div>
      </section>

      {/* Table / List */}
      <section className="bg-white rounded-2xl shadow-sm border border-[#eae1d9] overflow-hidden">
        <div className="p-4 md:p-5 border-b border-[#eae1d9] flex items-center justify-between">
          <h2 className="font-headline-md text-lg text-[#1f1b16] font-bold">Daftar Akun</h2>
          <span className="text-[11px] text-[#807666] font-mono">{filteredUsers.length} data</span>
        </div>

        {filteredUsers.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#665d52]">
            {searchQuery || selectedRole !== 'all' || selectedStatus !== 'all' ? 'Tidak ada akun yang cocok dengan filter.' : 'Belum ada akun. Klik "Tambah Akun" atau "Generate dari Jemaat".'}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-xs" role="grid">
                <thead>
                  <tr className="bg-[#fbf2ea] text-left text-[10px] font-bold text-[#785600] uppercase tracking-wider">
                    <th className="p-3 w-10"><input type="checkbox" checked={selectedIds.size === paginatedUsers.length && paginatedUsers.length > 0} onChange={toggleSelectAll} className="w-4 h-4 text-[#785600] rounded border-[#d2c5b2] focus:ring-[#785600]" /></th>
                    <th className="p-3">ID</th>
                    <th className="p-3">Nama</th>
                    <th className="p-3">No. WhatsApp</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Kelas Asuhan</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Last Login</th>
                    <th className="p-3 w-40">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eae1d9]">
                  {paginatedUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-[#fffdf8]">
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(user.id)}
                          onChange={() => toggleSelect(user.id)}
                          className="w-4 h-4 text-[#785600] rounded border-[#d2c5b2] focus:ring-[#785600]"
                        />
                      </td>
                      <td className="p-3 font-mono text-[#807666]">{user.id}</td>
                      <td className="p-3 font-semibold text-[#1f1b16]">{user.nama}</td>
                      <td className="p-3 font-mono text-[#665d52]">{maskPhone(user.no_whatsapp)}</td>
                      <td className="p-3">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#fbf2ea] text-[#785600] text-[10px] font-bold">{user.role}</span>
                      </td>
                      <td className="p-3 text-[#665d52]">{user.kelas_asuhan || '-'}</td>
                      <td className="p-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono ${
                          user.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-zinc-100 text-zinc-500'
                        }`}>
                          {user.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="p-3 text-[#665d52] font-mono">{formatLastLogin(user.last_login)}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(user)}
                            className={`px-2.5 py-1.5 rounded-lg text-[10px] font-semibold ${
                              canWriteUsers ? 'border border-[#d2c5b2] text-[#785600] hover:border-[#785600] hover:bg-[#fbf2ea]' : 'border border-[#eae1d9] text-[#807666] opacity-60 cursor-not-allowed'
                            }`}
                            disabled={saving || !canWriteUsers}
                            title={canWriteUsers ? 'Edit' : 'Tidak memiliki izin'}
                          >
                            <span className="material-symbols-outlined text-[14px]">edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openResetPinModal(user)}
                            className={`px-2.5 py-1.5 rounded-lg text-[10px] font-semibold ${
                              canWriteUsers ? 'border border-[#d2c5b2] text-[#785600] hover:border-[#785600] hover:bg-[#fbf2ea]' : 'border border-[#eae1d9] text-[#807666] opacity-60 cursor-not-allowed'
                            }`}
                            disabled={saving || !canWriteUsers}
                            title={canWriteUsers ? 'Reset PIN' : 'Tidak memiliki izin'}
                          >
                            <span className="material-symbols-outlined text-[14px]">key</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openSetActiveModal(user)}
                            className={`px-2.5 py-1.5 rounded-lg text-[10px] font-semibold ${
                              canWriteUsers
                                ? user.is_active
                                  ? 'border border-rose-200 text-rose-700 hover:bg-rose-50'
                                  : 'border border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                                : 'border border-[#eae1d9] text-[#807666] opacity-60 cursor-not-allowed'
                            }`}
                            disabled={saving || !canWriteUsers}
                            title={canWriteUsers ? (user.is_active ? 'Nonaktifkan' : 'Aktifkan') : 'Tidak memiliki izin'}
                          >
                            <span className="material-symbols-outlined text-[14px]">{user.is_active ? 'block' : 'check_circle'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openDeleteModal(user)}
                            className={`px-2.5 py-1.5 rounded-lg text-[10px] font-semibold ${
                              canDeleteUsers ? 'border border-rose-200 text-rose-700 hover:bg-rose-50' : 'border border-[#eae1d9] text-[#807666] opacity-60 cursor-not-allowed'
                            }`}
                            disabled={saving || !canDeleteUsers || user.id === currentUser?.id}
                            title={canDeleteUsers && user.id !== currentUser?.id ? 'Hapus' : user.id === currentUser?.id ? 'Tidak bisa hapus sendiri' : 'Tidak memiliki izin'}
                          >
                            <span className="material-symbols-outlined text-[14px]">delete</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openRevokeModal(user)}
                            className={`px-2.5 py-1.5 rounded-lg text-[10px] font-semibold ${
                              canRevoke ? 'border border-blue-200 text-blue-700 hover:bg-blue-50' : 'border border-[#eae1d9] text-[#807666] opacity-60 cursor-not-allowed'
                            }`}
                            disabled={saving || !canRevoke || user.id === currentUser?.id}
                            title={canRevoke && user.id !== currentUser?.id ? 'Revoke sesi' : user.id === currentUser?.id ? 'Tidak bisa revoke sendiri' : 'Tidak memiliki izin'}
                          >
                            <span className="material-symbols-outlined text-[14px]">logout</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-[#eae1d9]">
              {paginatedUsers.map((user) => (
                <div key={user.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(user.id)}
                      onChange={() => toggleSelect(user.id)}
                      className="w-4 h-4 text-[#785600] rounded border-[#d2c5b2] focus:ring-[#785600] mt-1 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm text-[#1f1b16] truncate">{user.nama}</span>
                        <span className="font-mono text-[10px] text-[#807666]">{user.id}</span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#fbf2ea] text-[#785600] text-[10px] font-bold">{user.role}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-3 text-[11px] text-[#665d52]">
                        <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[12px]">phone</span>{maskPhone(user.no_whatsapp)}</span>
                        {user.kelas_asuhan && <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[12px]">class</span>{user.kelas_asuhan}</span>}
                        <span className="flex items-center gap-1">
                          <span className={`material-symbols-outlined text-[12px] ${user.is_active ? 'text-emerald-700' : 'text-zinc-500'}`}>
                            {user.is_active ? 'check_circle' : 'cancel'}
                          </span>
                          {user.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                        <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[12px]">login</span>{formatLastLogin(user.last_login)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[#f0eae2]">
                    <button
                      type="button"
                      onClick={() => openEditModal(user)}
                      className={`flex-1 min-w-[80px] px-3 py-2 rounded-xl text-xs font-semibold ${
                        canWriteUsers ? 'border border-[#d2c5b2] text-[#785600] hover:border-[#785600] hover:bg-[#fbf2ea]' : 'border border-[#eae1d9] text-[#807666] opacity-60 cursor-not-allowed'
                      }`}
                      disabled={saving || !canWriteUsers}
                    >
                      <span className="material-symbols-outlined text-[14px] inline-block mr-1">edit</span> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => openResetPinModal(user)}
                      className={`flex-1 min-w-[80px] px-3 py-2 rounded-xl text-xs font-semibold ${
                        canWriteUsers ? 'border border-[#d2c5b2] text-[#785600] hover:border-[#785600] hover:bg-[#fbf2ea]' : 'border border-[#eae1d9] text-[#807666] opacity-60 cursor-not-allowed'
                      }`}
                      disabled={saving || !canWriteUsers}
                    >
                      <span className="material-symbols-outlined text-[14px] inline-block mr-1">key</span> Reset PIN
                    </button>
                    <button
                      type="button"
                      onClick={() => openSetActiveModal(user)}
                      className={`flex-1 min-w-[80px] px-3 py-2 rounded-xl text-xs font-semibold ${
                        canWriteUsers
                          ? user.is_active
                            ? 'border border-rose-200 text-rose-700 hover:bg-rose-50'
                            : 'border border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                          : 'border border-[#eae1d9] text-[#807666] opacity-60 cursor-not-allowed'
                      }`}
                      disabled={saving || !canWriteUsers}
                    >
                      {user.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openDeleteModal(user)}
                      className={`flex-1 min-w-[80px] px-3 py-2 rounded-xl text-xs font-semibold ${
                        canDeleteUsers && user.id !== currentUser?.id ? 'border border-rose-200 text-rose-700 hover:bg-rose-50' : 'border border-[#eae1d9] text-[#807666] opacity-60 cursor-not-allowed'
                      }`}
                      disabled={saving || !canDeleteUsers || user.id === currentUser?.id}
                    >
                      <span className="material-symbols-outlined text-[14px] inline-block mr-1">delete</span> Hapus
                    </button>
                    <button
                      type="button"
                      onClick={() => openRevokeModal(user)}
                      className={`flex-1 min-w-[80px] px-3 py-2 rounded-xl text-xs font-semibold ${
                        canRevoke && user.id !== currentUser?.id ? 'border border-blue-200 text-blue-700 hover:bg-blue-50' : 'border border-[#eae1d9] text-[#807666] opacity-60 cursor-not-allowed'
                      }`}
                      disabled={saving || !canRevoke || user.id === currentUser?.id}
                    >
                      <span className="material-symbols-outlined text-[14px] inline-block mr-1">logout</span> Revoke
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-[#eae1d9] flex flex-col sm:flex-row items-center justify-between gap-2">
            <span className="text-[11px] text-[#807666]">Halaman {currentPage} dari {totalPages}</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1 || saving}
                className="px-3 py-1.5 rounded-lg border border-[#d2c5b2] text-[#665d52] text-xs font-semibold disabled:opacity-40 hover:border-[#785600]"
              >
                <span className="material-symbols-outlined text-[16px]">chevron_left</span>
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`w-8 h-8 rounded-lg text-xs font-bold ${
                    page === currentPage ? 'bg-[#785600] text-white' : 'text-[#665d52] hover:bg-[#fbf2ea]'
                  }`}
                >
                  {page}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages || saving}
                className="px-3 py-1.5 rounded-lg border border-[#d2c5b2] text-[#665d52] text-xs font-semibold disabled:opacity-40 hover:border-[#785600]"
              >
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Unified Modal for all operations */}
      {form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm" onClick={closeForm}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 md:p-6 border-b border-[#eae1d9] flex items-center justify-between sticky top-0 bg-white z-10 rounded-t-2xl">
              <h2 className="font-headline-md text-lg text-[#1f1b16] font-bold">
                {form.mode === 'create' ? 'Tambah Akun' :
                 form.mode === 'update' ? `Edit Akun: ${form.userName}` :
                 form.mode === 'resetPin' ? `Reset PIN: ${form.userName}` :
                 form.mode === 'setActive' ? `${form.isActive ? 'Aktifkan' : 'Nonaktifkan'}: ${form.userName}` :
                 form.mode === 'delete' ? `Hapus Akun: ${form.userName}` :
                 form.mode === 'revoke' ? `Revoke Sesi: ${form.userName}` :
                 `Reset PIN Massal (${selectedIds.size} akun)`}
              </h2>
              <button type="button" onClick={closeForm} className="text-xs text-[#665d52] hover:underline">Tutup</button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 md:p-6 space-y-4">
              {(form.mode === 'create' || form.mode === 'update') && (
                <>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#665d52]">Nama <span className="text-rose-500">*</span></label>
                    <input
                      type="text"
                      name="nama"
                      defaultValue={form.values.nama}
                      onChange={(e) => setForm({ ...form, values: { ...form.values, nama: e.target.value } })}
                      className="w-full px-3 py-2 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-xs focus:outline-none focus:ring-1 focus:ring-[#785600]"
                      required
                      autoFocus
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#665d52]">Nomor WhatsApp <span className="text-rose-500">*</span></label>
                    <input
                      type="tel"
                      name="no_whatsapp"
                      defaultValue={form.values.no_whatsapp}
                      onChange={(e) => setForm({ ...form, values: { ...form.values, no_whatsapp: e.target.value } })}
                      className="w-full px-3 py-2 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-xs focus:outline-none focus:ring-1 focus:ring-[#785600]"
                      placeholder="628xxxxxxxxxx"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#665d52]">Role <span className="text-rose-500">*</span></label>
                    <select
                      name="role"
                      defaultValue={form.values.role}
                      onChange={(e) => setForm({ ...form, values: { ...form.values, role: e.target.value as FormState['values']['role'] } })}
                      className="w-full px-3 py-2 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-xs focus:outline-none focus:ring-1 focus:ring-[#785600]"
                    >
                      {ROLE_OPTIONS.map((r) => (
                        <option key={r.value} value={r.value}>{r.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-[#665d52]">Kelas Asuhan (opsional)</label>
                    <input
                      type="text"
                      name="kelas_asuhan"
                      defaultValue={form.values.kelas_asuhan}
                      onChange={(e) => setForm({ ...form, values: { ...form.values, kelas_asuhan: e.target.value } })}
                      className="w-full px-3 py-2 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-xs focus:outline-none focus:ring-1 focus:ring-[#785600]"
                      placeholder="Contoh: Anak-anak 1, Remaja, Dewasa"
                    />
                  </div>
                  {form.mode === 'create' && (
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-[#665d52]">PIN 6 Digit <span className="text-rose-500">*</span></label>
                      <input
                        type="password"
                        name="pin"
                        defaultValue={form.values.pin}
                        onChange={(e) => setForm({ ...form, values: { ...form.values, pin: e.target.value } })}
                        className="w-full px-3 py-2 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-xs focus:outline-none focus:ring-1 focus:ring-[#785600]"
                        maxLength={6}
                        pattern="\\d{6}"
                        required
                      />
                      <p className="text-[10px] text-[#807666]">Hanya angka, tepat 6 digit.</p>
                    </div>
                  )}
                </>
              )}
              {form.mode === 'resetPin' && (
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-[#665d52]">PIN Baru 6 Digit <span className="text-rose-500">*</span></label>
                  <input
                    type="password"
                    name="new_pin"
                    defaultValue={form.values.new_pin}
                    onChange={(e) => setForm({ ...form, values: { ...form.values, new_pin: e.target.value } })}
                    className="w-full px-3 py-2 rounded-xl border border-[#d2c5b2] bg-white text-[#1f1b16] text-xs focus:outline-none focus:ring-1 focus:ring-[#785600]"
                    maxLength={6}
                    pattern="\\d{6}"
                    required
                    autoFocus
                  />
                  <p className="text-[10px] text-[#807666]">Hanya angka, tepat 6 digit.</p>
                </div>
              )}
              {form.mode === 'setActive' && (
                <div className="space-y-2 text-center py-2">
                  <p className="text-sm text-[#1f1b16]">
                    Yakin ingin <strong>{form.isActive ? 'mengaktifkan' : 'menonaktifkan'}</strong> akun <strong>{form.userName}</strong>?
                  </p>
                  <p className="text-xs text-[#665d52]">Pengguna {form.isActive ? 'bisa' : 'tidak bisa'} login setelah ini.</p>
                </div>
              )}
              {form.mode === 'delete' && (
                <div className="space-y-2 text-center py-2 border-l-4 border-rose-500 pl-4 bg-rose-50 rounded-r-xl">
                  <p className="text-sm text-[#1f1b16] font-semibold text-rose-800">⚠️ Aksi ini permanen dan tidak dapat dibatalkan!</p>
                  <p className="text-sm text-[#1f1b16]">
                    Yakin ingin menghapus akun <strong>{form.userName}</strong>?
                  </p>
                  <p className="text-xs text-rose-700">Semua data login dan sesi akan dihapus.</p>
                </div>
              )}
              {form.mode === 'revoke' && (
                <div className="space-y-2 text-center py-2 border-l-4 border-blue-500 pl-4 bg-blue-50 rounded-r-xl">
                  <p className="text-sm text-[#1f1b16] font-semibold text-blue-800">Revoke Sesi Pengguna</p>
                  <p className="text-sm text-[#1f1b16]">
                    Yakin ingin memaksa logout akun <strong>{form.userName}</strong>?
                  </p>
                  <p className="text-xs text-blue-700">Pengguna harus login ulang dengan PIN mereka.</p>
                </div>
              )}
              {form.mode === 'bulkReset' && (
                <div className="space-y-2 text-center py-2 border-l-4 border-amber-500 pl-4 bg-amber-50 rounded-r-xl">
                  <p className="text-sm text-[#1f1b16] font-semibold text-amber-800">Reset PIN Massal ke DOB (ddmmyy)</p>
                  <p className="text-sm text-[#1f1b16]">
                    Akan mereset PIN untuk <strong>{selectedIds.size} akun terpilih</strong>.
                  </p>
                  <p className="text-xs text-amber-700">PIN baru: ddmmyy dari tanggal_lahir jemaat (fallback 123456).</p>
                </div>
              )}
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#785600] text-white text-xs font-bold disabled:opacity-40 hover:bg-[#986d00]"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {form.mode === 'create' ? 'save' :
                     form.mode === 'update' ? 'save' :
                     form.mode === 'resetPin' ? 'key' :
                     form.mode === 'setActive' ? 'power_settings_new' :
                     form.mode === 'delete' ? 'delete' :
                     form.mode === 'revoke' ? 'logout' : 'key'}
                  </span>
                  {saving ? 'Menyimpan…' :
                   form.mode === 'create' ? 'Simpan' :
                   form.mode === 'update' ? 'Simpan Perubahan' :
                   form.mode === 'resetPin' ? 'Reset PIN' :
                   form.mode === 'setActive' ? (form.isActive ? 'Aktifkan' : 'Nonaktifkan') :
                   form.mode === 'delete' ? 'Hapus' :
                   form.mode === 'revoke' ? 'Revoke' : 'Reset PIN Massal'}
                </button>
                <button type="button" onClick={closeForm} className="flex-1 px-4 py-2.5 rounded-xl border border-[#d2c5b2] bg-white text-[#665d52] text-xs font-semibold">Batal</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Generate Confirm Modal */}
      {generateConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm" onClick={() => setGenerateConfirm(false)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 md:p-6 border-b border-[#eae1d9] flex items-center justify-between">
              <h2 className="font-headline-md text-lg text-[#1f1b16] font-bold">Generate Akun dari Jemaat</h2>
            </div>
            <div className="p-5 md:p-6 space-y-3 text-sm text-[#1f1b16]">
              <p>Ini akan membuat akun untuk semua jemaat yang:</p>
              <ul className="list-disc list-inside space-y-1 text-xs text-[#665d52] ml-2">
                <li>Memiliki nomor HP (no_hp atau hp_wali)</li>
                <li>Belum memiliki akun di sistem</li>
                <li>Nomor HP unik (tidak duplikat di Users maupun dalam batch ini)</li>
              </ul>
              <p className="text-xs text-rose-600 font-semibold">PIN awal: ddmmyy dari tanggal_lahir (fallback 123456). Role: Jemaat. Status: Aktif.</p>
              <p className="text-xs text-[#665d52]">Proses ini tidak bisa dibatalkan, tapi akun yang gagal akan dilewati.</p>
            </div>
            <div className="p-5 md:p-6 border-t border-[#eae1d9] flex items-center gap-2 justify-end">
              <button type="button" onClick={() => setGenerateConfirm(false)} className="px-4 py-2.5 rounded-xl border border-[#d2c5b2] bg-white text-[#665d52] text-xs font-semibold">Batal</button>
              <button
                type="button"
                onClick={handleGenerateFromJemaat}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#785600] text-white text-xs font-bold disabled:opacity-40 hover:bg-[#986d00]"
              >
                <span className="material-symbols-outlined text-[16px]">auto_awesome</span> Generate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}