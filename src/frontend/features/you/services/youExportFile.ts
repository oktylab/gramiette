import type { YouExportWanted } from '@/frontend/features/you/schemas/youExport'
import type { ExportCall } from '@/frontend/hooks/export/useExport'
import { fileFromApi, keepFile, type PhoneFile } from '@/frontend/services/phone/phoneShare'
import { APP } from '@/shared/config/system/app'
import { pathTo } from '@/shared/core/endpoint'
import { dataFiles } from '@/shared/schemas/profile/dataFiles'
import { youLogFile } from './youLogFile'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Wanted = Exclude<YouExportWanted, { is: 'activities' }>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function youExportFile({ wanted, signal }: ExportCall<Wanted>): Promise<PhoneFile | null> {
  if (wanted.is === 'logs') return youLogFile(wanted.span)
  const query = wanted.is === 'table' ? { format: 'csv', kind: wanted.kind, ...wanted.days } : {}
  const draft = await fileFromApi(pathTo(dataFiles.export, { query }), `${APP.id}-export`)
  return signal.aborted ? null : keepFile(draft)
}
