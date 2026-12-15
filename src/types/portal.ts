export interface JemaatMember {
  id: string;
  nama_lengkap: string;
  nama_panggilan: string;
  tanggal_lahir: string;
  jenis_kelamin: string;
  kelas_kategorial: string;
  no_hp: string;
  nama_wali: string;
  hp_wali: string;
  alamat: string;
  status_keanggotaan: string;
  is_baptis: boolean;
  catatan_pastoral: string;
}

export interface PortalUser {
  id: string;
  no_whatsapp: string;
  pin_hash: string;
  nama: string;
  role: 'Gembala' | 'Sekretariat' | 'Guru' | 'Jemaat';
  kelas_asuhan: string;
  is_active: boolean;
  last_login: string;
}