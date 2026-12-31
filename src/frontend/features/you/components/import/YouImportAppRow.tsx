import { type ReactElement, useRef } from 'react'
import { UiAppLogo, UiPickFile, UiRow } from '@/frontend/components/ui'
import type { ImportApp } from '@/shared/enums/activity'
import { YOU_IMPORT_ZIP_TYPES } from '@/frontend/features/you/config/youImport'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouImportAppRowProps {
  app: ImportApp
  brings: string
  types: string
  onFile: (file: File) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouImportAppRow({ app, brings, types, onFile }: YouImportAppRowProps): ReactElement {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div>
      <UiPickFile ref={input} accept={`${types},${YOU_IMPORT_ZIP_TYPES}`} onFile={onFile} />
      <UiRow title={<UiAppLogo hasName app={app} />} value={brings} hasChevron onClick={() => input.current?.click()} />
    </div>
  )
}
