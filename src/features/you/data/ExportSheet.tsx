import { type ReactElement, useState } from 'react'
import { Row, Sheet } from '@/components/ui'
import { APP } from '@/config/app'
import { CsvKind, dataFiles } from '@/contracts/dataFiles'
import { pathTo } from '@/core/endpoint'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import { saveFromApi } from '@/page/native/files/saveFile'
import { exportActivities } from './exportActivities'

// The diary as files for other programs: everything in one, or a table of one thing.
export function ExportSheet({ onClose }: { onClose: () => void }): ReactElement {
  const { t } = useApp()
  const { save } = useSave()
  // the file that is being made
  const [making, setMaking] = useState<string | null>(null)

  function make(file: string, work: () => Promise<void>): void {
    if (making) return
    setMaking(file)
    void save(work).then(() => setMaking(null))
  }
  const saveAs = (file: string, query: { format?: string; kind?: string }): void =>
    make(file, () => saveFromApi(pathTo(dataFiles.export, { query }), `${APP.file}-${file}`))

  const says = (file: string, kind: string): string => (making === file ? t('you.export.running') : kind)
  return (
    <Sheet open onClose={onClose} title={t('you.export')}>
      <div className="sect-b">
        <Row
          title={t('you.export.json')}
          value={says('export.json', 'JSON')}
          onClick={() => saveAs('export.json', {})}
        />
        <Row
          title={t('you.export.activities')}
          value={says('activities', 'GPX')}
          onClick={() => make('activities', exportActivities)}
        />
        {CsvKind.options.map((kind) => (
          <Row
            key={kind}
            title={t(`you.export.${kind}`)}
            value={says(`${kind}.csv`, 'CSV')}
            onClick={() => saveAs(`${kind}.csv`, { format: 'csv', kind })}
          />
        ))}
      </div>
    </Sheet>
  )
}
