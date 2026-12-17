import type { Role } from './roles';

export type ManageReadEntity =
  | 'audit'
  | 'claims'
  | 'kelas'
  | 'presensi-sesi'
  | 'persembahan'
  | 'tamu'
  | 'doa'
  | 'notifikasi'
  | 'notification-recipients'
  | 'guru-options'
  | 'data-quality'
  | 'backups';

export type ManageWriteOp =
  | 'jemaat:save'
  | 'jemaat:setStatus'
  | 'jemaat:merge'
  | 'jemaat:import'
  | 'jemaat:setCabangBatch'
  | 'users:update'
  | 'users:delete'
  | 'users:bulkReset'
  | 'users:revoke'
  | 'kelas:save'
  | 'kelas:delete'
  | 'presensi-sesi:setStatus'
  | 'persembahan:verify'
  | 'persembahan:updateMeta'
  | 'tamu:followup'
  | 'doa:assign'
  | 'notifikasi:create'
  | 'notifikasi:updateStatus'
  | 'notifikasi:send'
  | 'notifikasi:retry'
  | 'backup:create';

const READ_ACCESS: Record<ManageReadEntity, Role[]> = {
  audit: ['Gembala', 'Sekretariat'],
  claims: ['Gembala', 'Sekretariat'],
  kelas: ['Gembala', 'Sekretariat', 'Guru'],
  'presensi-sesi': ['Gembala', 'Sekretariat', 'Guru'],
  persembahan: ['Gembala', 'Sekretariat', 'Guru'],
  tamu: ['Gembala', 'Sekretariat', 'Guru'],
  doa: ['Gembala', 'Sekretariat', 'Guru'],
  notifikasi: ['Gembala', 'Sekretariat'],
  'notification-recipients': ['Gembala', 'Sekretariat'],
  'guru-options': ['Gembala', 'Sekretariat'],
  'data-quality': ['Sekretariat'],
  backups: ['Sekretariat'],
};

const WRITE_ACCESS: Record<ManageWriteOp, Role[]> = {
  'jemaat:save': ['Gembala', 'Sekretariat'],
  'jemaat:setStatus': ['Gembala', 'Sekretariat'],
  'jemaat:merge': ['Sekretariat'],
  'jemaat:import': ['Gembala', 'Sekretariat'],
  'jemaat:setCabangBatch': ['Gembala', 'Sekretariat'],
  'users:update': ['Sekretariat'],
  'users:delete': ['Sekretariat'],
  'users:bulkReset': ['Sekretariat'],
  'users:revoke': ['Sekretariat'],
  'kelas:save': ['Gembala', 'Sekretariat'],
  'kelas:delete': ['Gembala', 'Sekretariat'],
  'presensi-sesi:setStatus': ['Gembala', 'Sekretariat'],
  'persembahan:verify': ['Gembala', 'Sekretariat'],
  'persembahan:updateMeta': ['Gembala', 'Sekretariat'],
  'tamu:followup': ['Gembala', 'Sekretariat'],
  'doa:assign': ['Gembala', 'Sekretariat'],
  'notifikasi:create': ['Gembala', 'Sekretariat'],
  'notifikasi:updateStatus': ['Gembala', 'Sekretariat'],
  'notifikasi:send': ['Gembala', 'Sekretariat'],
  'notifikasi:retry': ['Gembala', 'Sekretariat'],
  'backup:create': ['Sekretariat'],
};

export function isManageReadEntity(value: string): value is ManageReadEntity {
  return Object.prototype.hasOwnProperty.call(READ_ACCESS, value);
}

export function isManageWriteOp(value: string): value is ManageWriteOp {
  return Object.prototype.hasOwnProperty.call(WRITE_ACCESS, value);
}

export function canManageRead(role: Role, entity: string): entity is ManageReadEntity {
  return isManageReadEntity(entity) && READ_ACCESS[entity].includes(role);
}

export function canManageWrite(role: Role, op: string): op is ManageWriteOp {
  return isManageWriteOp(op) && WRITE_ACCESS[op].includes(role);
}

export function getManageReadRoles(entity: ManageReadEntity): Role[] {
  return READ_ACCESS[entity];
}

export function getManageWriteRoles(op: ManageWriteOp): Role[] {
  return WRITE_ACCESS[op];
}
