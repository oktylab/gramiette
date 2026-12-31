import { LOOK_LANGUAGES } from '@/frontend/config/look/lookLanguages'
import { APP_SETTINGS } from '@/shared/config/settings/app'
import { ALLERGENS } from '@/shared/enums/allergens'
import { ENERGY_UNITS, UNIT_SYSTEMS } from '@/shared/enums/units'
import { isLocale } from '@/shared/utils/locales'
import type { YouChoice, YouNow, YouNumber, YouOption, YouSetting } from '@/frontend/features/you/schemas/youSettings'
import { formatCap } from '@/frontend/utils/format/formatCap'
import { usualGlasses } from '@/frontend/utils/format/formatMakeFormat'
import { inUnits } from './youInUnits'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function generalSettings({ t, fmt, user }: YouNow): YouSetting[] {
  const { showCalories, dayStartHour, weekStart } = user.settings
  return [
    {
      id: 'showCalories',
      kind: 'switch',
      title: t('you.showCalories'),
      isOn: showCalories,
      saves: (isOn) => ({ settings: { showCalories: isOn } }),
    },
    youChoice(
      'language',
      t('you.language'),
      isLocale(user.locale) ? user.locale : 'en',
      LOOK_LANGUAGES.map(({ id, name }) => ({ value: id, label: name, saves: { locale: id } })),
    ),
    youChoice(
      'units',
      t('you.units'),
      user.unitSystem,
      UNIT_SYSTEMS.map((value) => ({ value, label: t(`you.units.${value}`), saves: { unitSystem: value } })),
    ),
    youChoice(
      'energyUnit',
      t('you.energyUnit'),
      user.energyUnit,
      ENERGY_UNITS.map((value) => ({ value, label: value === 'kj' ? 'kJ' : value, saves: { energyUnit: value } })),
    ),
    youChoice(
      'dayStart',
      t('you.dayStart'),
      dayStartHour,
      [0, 1, 2, 3, 4, 5, 6].map((hour) => ({
        value: hour,
        label: hour ? fmt.clock(`0${hour}:00`) : t('you.dayStart.midnight'),
        saves: { settings: { dayStartHour: hour } },
      })),
    ),
    youChoice(
      'weekStart',
      t('you.weekStart'),
      weekStart,
      APP_SETTINGS.specs.weekStart.options.map((value) => ({
        value,
        label: formatCap(
          fmt.date({ monday: '2026-10-19', saturday: '2026-10-24', sunday: '2026-10-18' }[value], { weekday: 'long' }),
        ),
        saves: { settings: { weekStart: value } },
      })),
    ),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function lookSettings({ t, user }: YouNow): YouSetting[] {
  return [
    youChoice(
      'theme',
      t('you.theme'),
      user.theme,
      (['system', 'light', 'dark'] as const).map((value) => ({
        value,
        label: t(`you.theme.${value}`),
        saves: { theme: value },
      })),
    ),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function foodSettings({ t, fmt, user }: YouNow): YouSetting[] {
  const { nutrientSystem } = user.settings
  const [glassSmall, glassLarge] = usualGlasses(user.unitSystem)
  const glass = (id: 'glassSmall' | 'glassLarge', automatic: number): YouNumber => ({
    id,
    kind: 'number',
    title: t(`you.set.${id}`),
    spec: inUnits(APP_SETTINGS.specs[id], fmt),
    value: user.settings[id],
    automatic,
    saves: (ml) => ({ settings: { [id]: ml } }),
  })
  return [
    youChoice(
      'nutrientSystem',
      t('you.nutrientSystem'),
      nutrientSystem,
      APP_SETTINGS.specs.nutrientSystem.options.map((value) => ({
        value,
        label: t(`you.nutrientSystem.${value}`),
        saves: { settings: { nutrientSystem: value } },
      })),
    ),
    glass('glassSmall', glassSmall),
    glass('glassLarge', glassLarge),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function allergenSettings({ t, user }: YouNow): YouSetting[] {
  const { allergens } = user.settings
  return ALLERGENS.map((allergen) => {
    const others = allergens.filter((one) => one !== allergen)
    return {
      kind: 'switch',
      title: formatCap(t(`allergen.${allergen}`)),
      isOn: allergens.includes(allergen),
      saves: (isOn) => ({ settings: { allergens: isOn ? [...others, allergen] : others } }),
    }
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function youChoice(id: string, title: string, value: string | number, options: YouOption[]): YouChoice {
  return { id, kind: 'choice', title, value, options }
}
