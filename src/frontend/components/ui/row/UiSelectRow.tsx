import { type ReactElement, type ReactNode, useState } from 'react'
import { UiSearchField } from '@/frontend/components/ui/field/UiSearchField'
import { UiPanel } from '@/frontend/components/ui/page/UiPanel'
import { UiSheet } from '@/frontend/components/ui/sheet/UiSheet'
import type { UiOption } from '@/frontend/utils/ui/uiParts'
import { UiCheckRow } from './UiCheckRow'
import { UiSigned } from '@/frontend/components/ui/icon/UiSigned'
import { UiRow } from './UiRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiSelectRowProps {
  title: ReactNode
  icon?: string
  about?: string | null | undefined
  options: (UiOption & { label: string; subtitle?: string | undefined; sign?: ReactNode; px?: number })[]
  none?: string | undefined
  sheetTitle?: string
  searchPlaceholder?: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiSelectRow({
  title,
  icon,
  about,
  options,
  none,
  sheetTitle = typeof title === 'string' ? title : undefined,
  searchPlaceholder,
}: UiSelectRowProps): ReactElement {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const chosen = options.find(({ isOn }) => isOn)
  const hasSearch = !!searchPlaceholder && options.length > 8
  const wanted = query.trim().toLowerCase()
  const now = chosen?.sign ? <UiSigned sign={chosen.sign}>{chosen.label}</UiSigned> : (chosen?.label ?? none)

  function open(): void {
    setQuery('')
    setIsOpen(true)
  }

  return (
    <>
      <UiRow {...(icon && { icon })} title={title} value={now} hasChevron onClick={open} />
      <UiSheet isOpen={isOpen} onClose={() => setIsOpen(false)} title={sheetTitle} size={hasSearch ? 'full' : 'plain'}>
        {about && <p className="mb-16 text-label-2">{about}</p>}
        {hasSearch && <UiSearchField look="sheet" value={query} onChange={setQuery} placeholder={searchPlaceholder} />}
        <UiPanel>
          {options.map(({ label, subtitle, sign, px, isOn, onPick }, i) =>
            label.toLowerCase().includes(wanted) ? (
              <UiCheckRow
                key={i}
                sign={sign}
                title={px ? <span style={{ fontSize: px }}>{label}</span> : label}
                subtitle={subtitle}
                isChosen={isOn}
                onPick={() => {
                  setIsOpen(false)
                  onPick()
                }}
              />
            ) : null,
          )}
        </UiPanel>
      </UiSheet>
    </>
  )
}
