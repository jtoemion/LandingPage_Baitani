import type { JemaatMember } from '@/types/portal';

// Data fiktif untuk keperluan tampilan portal. Jangan pernah mengisi file ini
// dengan data jemaat nyata — file ini ikut ter-bundle ke sisi klien.
const KELAS = [
  'Asuhan (0-3 Tahun)',
  'Indria (4-6 Tahun)',
  'Gabungan Pratama (7-9 Tahun)',
  'Madya (10-12 Tahun)',
  'Tunas Muda (13-15 Tahun)',
  'Remaja (16-19 Tahun)',
  'Pemuda (20-29 Tahun)',
  'Dewasa (30-55 Tahun)',
  'Dewasa Online (30-55 Tahun)',
  'Senior 1 (56-67 Tahun)',
  'Senior 2 (68+ Tahun)',
] as const;

export const JEMAAT_DUMMY: JemaatMember[] = Array.from({ length: 24 }, (_, i) => {
  const n = String(i + 1).padStart(2, '0');
  return {
    id: `JMT-D${n}`,
    nama_lengkap: `Jemaat Dummy ${n}`,
    nama_panggilan: `Dummy ${n}`,
    tanggal_lahir: `19${String(70 + (i % 20)).padStart(2, '0')}-0${(i % 9) + 1}-1${i % 9}`,
    jenis_kelamin: i % 2 === 0 ? 'L' : 'P',
    kelas_kategorial: KELAS[i % KELAS.length],
    no_hp: `0800000000${String(i + 1).padStart(2, '0')}`,
    nama_wali: 'Orang Tua (Ibu)',
    hp_wali: `0800000000${String(i + 1).padStart(2, '0')}`,
    alamat: 'Sukabumi',
    status_keanggotaan: 'Anggota Tetap',
    is_baptis: true,
    catatan_pastoral: '',
  };
});
