import type { ReactElement } from 'react'
import { Row, Sheet } from '@/components/ui'
import { APP } from '@/config/app'
import { CsvKind, dataFiles } from '@/contracts/dataFiles'
import { pathTo } from '@/core/endpoint'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import { saveFromApi } from '@/page/native/files/saveFile'

// The diary as files for other programs: everything in one, or a table of one thing.
export function ExportSheet({ onClose }: { onClose: () => void }): ReactElement {
  const { t } = useApp()
  const { saving, save } = useSave()

  function saveAs(file: string, query: { format?: string; kind?: string }): void {
    if (!saving) void save(() => saveFromApi(pathTo(dataFiles.export, { query }), `${APP.file}-${file}`))
  }

  return (
    <Sheet open onClose={onClose} title={t('you.export')}>
      <div className="sect-b">
        <Row title={t('you.export.json')} value="JSON" onClick={() => saveAs('export.json', {})} />
        {CsvKind.options.map((kind) => (
          <Row
            key={kind}
            title={t(`you.export.${kind}`)}
            value="CSV"
            onClick={() => saveAs(`${kind}.csv`, { format: 'csv', kind })}
          />
        ))}
      </div>
    </Sheet>
  )
}
