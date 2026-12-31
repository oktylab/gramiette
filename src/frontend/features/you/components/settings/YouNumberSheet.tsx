import { type ReactElement, useState } from 'react'
import { UiAmountStepper, UiMenu, UiSheet, UiSheetFoot } from '@/frontend/components/ui'
import type { AutoSpec, NumberSpec } from '@/shared/utils/defineSettings'
import { openPage } from '@/frontend/services/navigation/navigationOpenPage'
import { useApp } from '@/frontend/hooks/app/useApp'
import { YouAutoChoice } from './YouAutoChoice'
import { numberText, shown, stored, unitText } from '@/frontend/features/you/utils/settings/youInUnits'
import { WIKI_SLUGS } from '@/frontend/config/wikiSlugs.gen'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouNumberSheetProps {
  title: string
  about?: string | null | undefined
  spec: NumberSpec | AutoSpec
  value: number | null
  automatic?: number | undefined
  onDone: (value: number | null) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouNumberSheet({ title, about, spec, value, automatic, onDone }: YouNumberSheetProps): ReactElement {
  const app = useApp()
  const { t } = app
  const [draft, setDraft] = useState(value)
  const start = spec.default ?? automatic ?? (spec.min + spec.max) / 2
  const isOwn = spec.kind === 'number' || draft !== null
  const wiki = WIKI_SLUGS.find((slug) => slug === spec.wiki)
  const done = (): void => onDone(draft ?? spec.default)
  function read(): void {
    done()
    openPage(`/wiki/${wiki}`)
  }
  const isChanged = spec.kind === 'number' && draft !== spec.default
  const menu = (isChanged || !!wiki) && (
    <UiMenu
      label={t('common.more')}
      items={[
        isChanged && {
          label: t('you.set.back', { v: numberText(spec, spec.default, app) }),
          icon: 'undo',
          onClick: () => setDraft(spec.default),
        },
        !!wiki && { label: t('common.readMore'), icon: 'book', onClick: read },
      ]}
    />
  )
  return (
    <UiSheet isOpen onClose={done} title={title} action={menu}>
      {about && <p className="mb-16 text-label-2">{about}</p>}
      {spec.kind === 'auto' && (
        <YouAutoChoice
          title={title}
          isOwn={isOwn}
          automatic={automatic === undefined ? null : numberText(spec, automatic, app)}
          onOwn={(own) => setDraft(own ? stored(spec, shown(spec, start)) : null)}
        />
      )}
      {isOwn && (
        <UiAmountStepper
          value={draft === null ? null : shown(spec, draft)}
          step={shown(spec, spec.step)}
          min={shown(spec, spec.min)}
          max={shown(spec, spec.max)}
          unit={unitText(spec, app)}
          ariaLabel={title}
          onChange={(number) => setDraft(number === null ? null : number / (spec.show ?? 1))}
        />
      )}
      <UiSheetFoot label={t('common.done')} onGo={done} />
    </UiSheet>
  )
}
