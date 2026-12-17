import contract from './prayer-status.json';

export const prayerStatuses = contract.canonical;
export type PrayerStatus = keyof typeof prayerStatuses;
export type DisplayPrayerStatus = PrayerStatus | 'counseling' | 'unknown';

// Legacy sheet values are read-only aliases, not accepted write values.
export function displayPrayerStatus(value: string): DisplayPrayerStatus {
  for (const [key, canonical] of Object.entries(prayerStatuses)) {
    if (value === canonical) return key as PrayerStatus;
  }
  const legacy = contract.legacy as Record<string, DisplayPrayerStatus>;
  return Object.hasOwn(legacy, value) ? legacy[value] : 'unknown';
}

export function isPrayerStatus(value: unknown): value is string {
  return typeof value === 'string' && Object.values(prayerStatuses).includes(value);
}
