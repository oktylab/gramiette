import type { ReactElement } from 'react'
import { APP_SETTINGS } from '@/config/settings/app'
import { SettingRow } from '@/features/you/setting/SettingRow'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { useApp } from '@/page/app/useApp'
import { usualGlasses } from '@/page/format/makeFormat'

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
