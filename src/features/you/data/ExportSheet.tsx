import { type ReactElement, useState } from 'react'
import { Row, Sheet } from '@/components/ui'
import { APP } from '@/config/app'
import { activities } from '@/contracts/activities'
import { CsvKind, dataFiles } from '@/contracts/dataFiles'
import { pathTo } from '@/core/endpoint'
import { ask } from '@/page/api/request'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import { zip } from '@/page/files/zip'
import { localISO } from '@/page/format/days'
import { saveFile, saveFromApi } from '@/page/native/files/share'
import { gpxOf } from '@/rules/routes/gpxOf'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ExportSheet({ onClose }: { onClose: () => void }): ReactElement {
  const { t } = useApp()
  const { save } = useSave()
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function exportActivities(): Promise<void> {
  const { items } = await ask(activities.times, {})
  const files: { name: string; text: string }[] = []
  for (const { id, startedAt } of items) {
    const { item } = await ask(activities.get, { params: { id } })
    const start = new Date(startedAt)
    const clock = `${start.getHours()}`.padStart(2, '0') + `${start.getMinutes()}`.padStart(2, '0')
    files.push({ name: `${localISO(start)}-${clock}-${id.slice(0, 4)}.gpx`, text: gpxOf(item, APP.name) })
  }
  await saveFile(`${APP.file}-activities-${localISO()}.zip`, await zip(files))
}
