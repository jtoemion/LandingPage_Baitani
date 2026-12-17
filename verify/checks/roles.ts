import { READ_ROLES, WRITE_ROLES, getReadRoles, getWriteRoles } from '../../src/lib/portal/roles.ts';
import type { Role, ResourceName, WriteName } from '../../src/lib/portal/roles.ts';

let failCount = 0;

function check(name: string, condition: boolean, detail = '') {
  if (condition) {
    console.log(`ok  ${name}`);
  } else {
    console.log(`FAIL ${name} — ${detail}`);
    failCount++;
  }
}

const roles: Role[] = ['Gembala', 'Sekretariat', 'Guru', 'Jemaat'];
const readResources: ResourceName[] = ['sensus', 'presensi', 'tamu', 'persembahan', 'doa', 'roster', 'stats', 'birthdays', 'siteContent', 'pengumuman', 'kegiatan', 'renungan', 'users'];
const writeActions: WriteName[] = ['presensi', 'tamu', 'persembahan', 'doa', 'pin', 'roster', 'doaStatus', 'siteContent', 'pengumuman', 'kegiatan', 'renungan', 'users'];

// Expected read roles from CONTRACT.md
const expectedReadRoles: Record<ResourceName, Role[]> = {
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

const expectedWriteRoles: Record<WriteName, Role[]> = {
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

// Check READ_ROLES matrix matches CONTRACT.md
for (const resource of readResources) {
  const expected = expectedReadRoles[resource];
  const actual = READ_ROLES[resource];
  check(`READ_ROLES[${resource}] matches CONTRACT.md`, 
    JSON.stringify(actual) === JSON.stringify(expected),
    `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
  );
}

// Check WRITE_ROLES matrix matches CONTRACT.md
for (const action of writeActions) {
  const expected = expectedWriteRoles[action];
  const actual = WRITE_ROLES[action];
  check(`WRITE_ROLES[${action}] matches CONTRACT.md`,
    JSON.stringify(actual) === JSON.stringify(expected),
    `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
  );
}

// Check getReadRoles function
for (const resource of readResources) {
  const expected = expectedReadRoles[resource];
  const actual = getReadRoles(resource);
  check(`getReadRoles('${resource}') returns correct roles`,
    JSON.stringify(actual) === JSON.stringify(expected),
    `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
  );
}

// Check getWriteRoles function
for (const action of writeActions) {
  const expected = expectedWriteRoles[action];
  const actual = getWriteRoles(action);
  check(`getWriteRoles('${action}') returns correct roles`,
    JSON.stringify(actual) === JSON.stringify(expected),
    `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
  );
}

// Specific assertions per CONTRACT.md text

// doa read = Gembala only
check('doa read = Gembala only', 
  JSON.stringify(READ_ROLES.doa) === JSON.stringify(['Gembala']),
  `got ${JSON.stringify(READ_ROLES.doa)}`
);

// sensus/stats read = Gembala + Sekretariat
check('sensus read = Gembala + Sekretariat',
  JSON.stringify(READ_ROLES.sensus) === JSON.stringify(['Gembala', 'Sekretariat']),
  `got ${JSON.stringify(READ_ROLES.sensus)}`
);
check('stats read = Gembala + Sekretariat',
  JSON.stringify(READ_ROLES.stats) === JSON.stringify(['Gembala', 'Sekretariat']),
  `got ${JSON.stringify(READ_ROLES.stats)}`
);

// presensi/tamu/persembahan read = Gembala + Sekretariat + Guru
check('presensi read = Gembala + Sekretariat + Guru',
  JSON.stringify(READ_ROLES.presensi) === JSON.stringify(['Gembala', 'Sekretariat', 'Guru']),
  `got ${JSON.stringify(READ_ROLES.presensi)}`
);
check('tamu read = Gembala + Sekretariat + Guru',
  JSON.stringify(READ_ROLES.tamu) === JSON.stringify(['Gembala', 'Sekretariat', 'Guru']),
  `got ${JSON.stringify(READ_ROLES.tamu)}`
);
check('persembahan read = Gembala + Sekretariat + Guru',
  JSON.stringify(READ_ROLES.persembahan) === JSON.stringify(['Gembala', 'Sekretariat', 'Guru']),
  `got ${JSON.stringify(READ_ROLES.persembahan)}`
);

// roster read = all four roles; birthdays read = Gembala + Sekretariat only (round 7 F3)
check('roster read = all four roles',
  JSON.stringify(READ_ROLES.roster) === JSON.stringify(['Gembala', 'Sekretariat', 'Guru', 'Jemaat']),
  `got ${JSON.stringify(READ_ROLES.roster)}`
);
check('birthdays read = Gembala + Sekretariat',
  JSON.stringify(READ_ROLES.birthdays) === JSON.stringify(['Gembala', 'Sekretariat']),
  `got ${JSON.stringify(READ_ROLES.birthdays)}`
);

// roster write excludes Jemaat
check('roster write excludes Jemaat',
  !WRITE_ROLES.roster.includes('Jemaat') && 
  JSON.stringify(WRITE_ROLES.roster) === JSON.stringify(['Gembala', 'Sekretariat', 'Guru']),
  `got ${JSON.stringify(WRITE_ROLES.roster)}`
);

// doa/pin write = all four roles
check('doa write = all four roles',
  JSON.stringify(WRITE_ROLES.doa) === JSON.stringify(['Gembala', 'Sekretariat', 'Guru', 'Jemaat']),
  `got ${JSON.stringify(WRITE_ROLES.doa)}`
);
check('pin write = all four roles',
  JSON.stringify(WRITE_ROLES.pin) === JSON.stringify(['Gembala', 'Sekretariat', 'Guru', 'Jemaat']),
  `got ${JSON.stringify(WRITE_ROLES.pin)}`
);

if (failCount > 0) {
  console.log(`${failCount} check(s) failed`);
  process.exit(1);
}
console.log('all roles properties held');