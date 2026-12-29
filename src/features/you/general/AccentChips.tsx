import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { ACCENT_IDS, type AccentId, accentId, ACCENTS } from '@/config/accent'
import { applyAccent } from '@/page/app/look/appearance'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'

export function AccentChips(): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const chosen = accentId(user.settings.accent)

  function choose(accent: AccentId): void {
    applyAccent(accent)
    void save({ settings: { accent } })
  }

  return (
    <Item id="accent">
      <div className="you-seg">
        <span className="lrow-t">{t('you.accent')}</span>
        <div className="chips wrap" role="radiogroup" aria-label={t('you.accent')}>
          {ACCENT_IDS.map((id) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={id === chosen}
              className={id === chosen ? 'chip on' : 'chip'}
              onClick={() => choose(id)}
            >
              <svg
                className="you-dot"
                style={{ '--d': ACCENTS[id].dark.fill, '--l': ACCENTS[id].light.fill }}
                aria-hidden="true"
              />
              {t(`you.accent.${id}`)}
            </button>
          ))}
        </div>
      </div>
    </Item>
  )
}
