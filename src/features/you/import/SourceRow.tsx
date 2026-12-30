import { type ReactElement, useRef } from 'react'
import { AppLogo, PickFile, Row } from '@/components/ui'
import { IMPORT_APP_NAMES } from '@/config/importApps'
import { useApp } from '@/page/app/useApp'
import type { Source } from './sources'

interface SourceRowProps {
  source: Source
  onFile: (file: File) => void
}

export function SourceRow({ source, onFile }: SourceRowProps): ReactElement {
  const { t } = useApp()
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <PickFile ref={input} accept={source.types} onFile={onFile} />
      <Row
        title={
          <span className="signed">
            <AppLogo app={source.app} />
            {IMPORT_APP_NAMES[source.app]}
          </span>
        }
        value={t(source.brings)}
        chevron
        onClick={() => input.current?.click()}
      />
    </>
  )
}
