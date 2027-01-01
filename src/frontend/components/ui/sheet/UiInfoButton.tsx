import { type ReactElement, useState } from 'react'
import { UiIcon } from '@/frontend/components/ui/icon/UiIcon'
import type { UiInfo } from '@/frontend/utils/ui/uiParts'
import { UiButton } from '@/frontend/components/ui/choice/UiButton'
import { UiSheet } from './UiSheet'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiInfoButtonProps extends UiInfo {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiInfoButton({ title, wiki, more, children }: UiInfoButtonProps): ReactElement {
  const [isOpen, setIsOpen] = useState(false)
  const close = (): void => setIsOpen(false)
  return (
    <>
      <button
        type="button"
        className="relative inline-flex flex-none align-middle text-18 text-label-3 before:absolute before:-inset-13"
        aria-label={title}
        onClick={(event) => {
          event.stopPropagation()
          setIsOpen(true)
        }}
      >
        <UiIcon name="info" />
      </button>
      {isOpen && (
        <UiSheet isOpen onClose={close} title={title}>
          <div className="grid gap-12 pb-4 leading-[1.625] text-label-2">{children}</div>
          {wiki && more && (
            <UiButton icon="book" space={5} href={`/wiki/${wiki}`} onClick={close}>
              {more}
            </UiButton>
          )}
        </UiSheet>
      )}
    </>
  )
}
