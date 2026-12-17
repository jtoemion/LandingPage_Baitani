import { NextRequest, NextResponse } from 'next/server';
import { gasGet } from '@/lib/portal/gas';
import { requireReadAccess, upstreamErrorResponse, configErrorResponse } from '@/lib/portal/guard';

interface GasRosterRow {
  id: string;
  tanggal_ibadah: string;
  sesi_ibadah?: string;
  posisi_pelayanan?: string;
  nama_pelayan?: string;
  kelas_kategorial?: string;
  no_hp?: string;
  status_konfirmasi?: string;
  waktu_konfirmasi?: string | null;
}

/** The Sheet stores a willingness, the screen shows an attendance state. */
function toScreenStatus(status: string | undefined): string {
  switch ((status ?? '').trim()) {
    case 'Bersedia':
    case 'Hadir':
      return 'Hadir';
    case 'Tidak Bersedia':
    case 'Tidak Hadir':
      return 'Tidak Hadir';
    default:
      return 'Menunggu';
  }
}

export async function GET(request: NextRequest) {
  const access = await requireReadAccess('roster');
  if (!access.ok) return access.response;

  const { searchParams } = new URL(request.url);
  const tanggal = searchParams.get('tanggal') ?? undefined;

  const result = await gasGet<GasRosterRow[]>('getRoster', { tanggal });

  if (!result.ok) {
    if (result.kind === 'config') return configErrorResponse();
    if (result.kind === 'network') return upstreamErrorResponse();
    return NextResponse.json({ success: false, message: 'Gagal mengambil data.' }, { status: 400 });
  }

  const rows = Array.isArray(result.data) ? result.data : [];
  const data = rows.map((row) => ({
    id: row.id,
    tanggal_ibadah: row.tanggal_ibadah,
    waktu_ibadah: row.sesi_ibadah ?? '',
    peran: row.posisi_pelayanan ?? '',
    nama_lengkap: row.nama_pelayan ?? '',
    kelas_kategorial: row.kelas_kategorial ?? '',
    no_hp: row.no_hp ?? '',
    status_konfirmasi: toScreenStatus(row.status_konfirmasi),
    waktu_konfirmasi: row.waktu_konfirmasi ?? '',
  }));

  return NextResponse.json({ success: true, data });
}
