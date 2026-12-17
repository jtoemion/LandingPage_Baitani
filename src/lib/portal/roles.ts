export type Role = 'Gembala' | 'Sekretariat' | 'Guru' | 'Jemaat';

export type ResourceName =
  | 'sensus'
  | 'presensi'
  | 'tamu'
  | 'persembahan'
  | 'doa'
  | 'roster'
  | 'stats'
  | 'birthdays'
  | 'siteContent'
  | 'pengumuman'
  | 'kegiatan'
  | 'renungan'
  | 'users';

export type WriteName =
  | 'presensi'
  | 'tamu'
  | 'persembahan'
  | 'doa'
  | 'pin'
  | 'roster'
  | 'doaStatus'
  | 'siteContent'
  | 'pengumuman'
  | 'kegiatan'
  | 'renungan'
  | 'users';

export const READ_ROLES: Record<ResourceName, Role[]> = {
  sensus: ['Gembala', 'Sekretariat'],
  presensi: ['Gembala', 'Sekretariat', 'Guru'],
  tamu: ['Gembala', 'Sekretariat', 'Guru'],
  persembahan: ['Gembala', 'Sekretariat', 'Guru'],
  doa: ['Gembala'],
  roster: ['Gembala', 'Sekretariat', 'Guru', 'Jemaat'],
  stats: ['Gembala', 'Sekretariat'],
  birthdays: ['Gembala', 'Sekretariat'],
  siteContent: ['Sekretariat'],
  pengumuman: ['Gembala', 'Sekretariat', 'Guru', 'Jemaat'],
  kegiatan: ['Gembala', 'Sekretariat', 'Guru', 'Jemaat'],
  renungan: ['Gembala', 'Sekretariat', 'Guru', 'Jemaat'],
  users: ['Sekretariat'],
};

export const WRITE_ROLES: Record<WriteName, Role[]> = {
  presensi: ['Gembala', 'Sekretariat', 'Guru'],
  tamu: ['Gembala', 'Sekretariat', 'Guru'],
  persembahan: ['Gembala', 'Sekretariat', 'Guru'],
  doa: ['Gembala', 'Sekretariat', 'Guru', 'Jemaat'],
  pin: ['Gembala', 'Sekretariat', 'Guru', 'Jemaat'],
  roster: ['Gembala', 'Sekretariat', 'Guru'],
  doaStatus: ['Gembala', 'Sekretariat'],
  siteContent: ['Sekretariat'],
  pengumuman: ['Sekretariat'],
  kegiatan: ['Sekretariat'],
  renungan: ['Sekretariat'],
  users: ['Sekretariat'],
};

export function isRoleAllowed(role: Role, allowedRoles: Role[]): boolean {
  return allowedRoles.includes(role);
}

export function getReadRoles(resource: ResourceName): Role[] {
  return READ_ROLES[resource] ?? [];
}

export function getWriteRoles(action: WriteName): Role[] {
  return WRITE_ROLES[action] ?? [];
}