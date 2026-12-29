import type { ReactElement } from 'react'
import { SettingRow } from '@/features/you/setting/SettingRow'
import { APP_SETTINGS } from '@/config/settings/app'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { usualGlasses } from '@/page/format/format'

export function GlassRow({ id }: { id: 'glassSmall' | 'glassLarge' }): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const [glassSmall, glassLarge] = usualGlasses(user.unitSystem)
  return (
    <SettingRow
      id={id}
      settings={APP_SETTINGS}
      values={{ [id]: user.settings[id] }}
      automatic={{ glassSmall, glassLarge }}
      words={() => t(`you.set.${id}`)}
      onChange={(change) => void save({ settings: APP_SETTINGS.schema.parse(change) })}
    />
  )
}
