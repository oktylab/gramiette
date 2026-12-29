import type { UserSettings } from '@/config/settings/app'

// Another value than the default for each setting: one without a value here does not pass the type check.
export const OTHER_SETTINGS = {
  mealSlots: [{ id: 'one', name: 'One meal', from: '11:30' }],
  dayStartHour: 4,
  weekStart: 'sunday',
  glassSmall: 200,
  glassLarge: 750,
  ownTargets: { protein: 150 },
  weekdayKcal: [0, 100, 0, -100, 0, 0, 0],
  energyModel: { fatPerKg: 1 },
  nutrientSystem: 'dri',
  nutrientRefs: { iron: 20 },
  waterReminders: { enabled: true, from: '08:00', to: '20:00', everyMin: 60 },
  mealReminders: { lunch: { enabled: true, time: '12:00' } },
  weighInReminder: { enabled: true, time: '06:30' },
  offCountry: 'FR',
  foodSources: { usda: false },
  allergens: ['milk'],
  accent: 'iris',
  today: { order: ['meals', 'week', 'overview', 'activities', 'fits', 'drinks', 'note'], hidden: ['week'] },
  overview: { tiles: ['fibre'], more: ['iron'], compact: false },
  showMicronutrients: ['iron'],
  onboarded: true,
  healthSkip: ['weight:2026-12-01'],
} satisfies { [Key in keyof UserSettings]: UserSettings[Key] }
