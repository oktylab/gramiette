import type { ReactElement } from 'react'
import { AppLogo, Row } from '@/components/ui'
import { usePickFile } from '@/components/ui/field/usePickFile'
import { IMPORT_APP_NAMES } from '@/config/importApps'
import { useApp } from '@/page/app/useApp'
import type { Source } from './sources/Source'

interface SourceRowProps {
  source: Source
  onFile: (file: File) => void
}

export function SourceRow({ source, onFile }: SourceRowProps): ReactElement {
  const { t } = useApp()
  const [pick, input] = usePickFile(source.types, onFile)
  return (
    <>
      {input}
      <Row
        title={
          <span className="signed">
            <AppLogo app={source.app} />
            {IMPORT_APP_NAMES[source.app]}
          </span>
        }
        value={t(source.brings)}
        chevron
        onClick={pick}
      />
    </>
  )
}
