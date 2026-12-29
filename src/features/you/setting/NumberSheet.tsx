import { useRouter } from 'next/navigation'
import { type ReactElement, useState } from 'react'
import { Menu, Segmented, Sheet, SheetFoot, Stepper } from '@/components/ui'
import { wikiPage } from '@/components/wiki/page'
import type { AutoSpec, NumberSpec } from '@/config/settings/define'
import { useApp } from '@/page/app/useApp'
import { shown, stored } from './registry'
import { useNumberText } from './useNumberText'

interface NumberSheetProps {
  title: string
  why?: string | null | undefined
  spec: NumberSpec | AutoSpec
  value: number | null
  automatic: number | undefined
  /** told what was chosen when the sheet closes */
  onDone: (value: number | null) => void
}

// One number: change it, put it back, read about it.
export function NumberSheet({ title, why, spec, value, automatic, onDone }: NumberSheetProps): ReactElement {
  const { t } = useApp()
  const router = useRouter()
  const { unit, text } = useNumberText()
  const [draft, setDraft] = useState(value)
  const start = spec.default ?? automatic ?? (spec.min + spec.max) / 2
  const isOwn = spec.kind === 'number' || draft !== null
  const wiki = wikiPage(spec.wiki)
  const done = (): void => onDone(draft ?? spec.default)
  function read(): void {
    done()
    router.push(`/wiki/${wiki}`)
  }
  const isChanged = spec.kind === 'number' && draft !== spec.default
  const menu = (isChanged || !!wiki) && (
    <Menu
      label={t('common.more')}
      items={[
        isChanged && {
          label: t('you.set.back', { v: text(spec, spec.default) }),
          icon: 'undo',
          onClick: () => setDraft(spec.default),
        },
        !!wiki && { label: t('you.readMore'), icon: 'book', onClick: read },
      ]}
    />
  )
  return (
    <Sheet open onClose={done} title={title} action={menu}>
      {why && <p className="mb-4 text-label-2">{why}</p>}
      {spec.kind === 'auto' && (
        <div className="mb-3">
          <Segmented
            label={title}
            value={isOwn ? 'own' : 'auto'}
            onChange={(choice) => setDraft(choice === 'own' ? stored(spec, shown(spec, start)) : null)}
            options={[
              { value: 'auto', label: t('you.set.auto') },
              { value: 'own', label: t('you.set.own') },
            ]}
          />
        </div>
      )}
      {isOwn && (
        <Stepper
          value={draft === null ? null : shown(spec, draft)}
          step={shown(spec, spec.step)}
          min={shown(spec, spec.min)}
          max={shown(spec, spec.max)}
          unit={unit(spec)}
          ariaLabel={title}
          onChange={(number) => setDraft(number === null ? null : number / (spec.show ?? 1))}
        />
      )}
      <SheetFoot label={t('you.done')} onGo={done} />
    </Sheet>
  )
}
