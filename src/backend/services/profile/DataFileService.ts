import { APP } from '@/shared/config/system/app'

import { RecordingService } from '@/backend/services/activity/RecordingService'
import { Packing } from '@/shared/utils/Packing'
import { Service } from '@/backend/core/Service'
import type { Read } from '@/shared/core/endpoint'
import type { dataFiles } from '@/shared/schemas/profile/dataFiles'
import type { DataFile } from '@/backend/schemas/profile/dataFile'
import { dayOf } from '@/shared/utils/days'
import type { Profile } from '@/backend/database/tables/profiles'
import { CsvService } from './CsvService'
import { TransferService } from './TransferService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class DataFileService extends Service {
  private readonly tables = this.scope.use(CsvService)
  private readonly transfer = this.scope.use(TransferService)
  private readonly recordings = this.scope.use(RecordingService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async export(user: Profile, { format, kind, ...days }: Read<typeof dataFiles.export>['query']): Promise<DataFile> {
    const day = dayOf(new Date())
    if (format === 'csv')
      return {
        content: await this.tables.export(user.id, kind, days),
        type: 'text/csv',
        name: `${APP.id}-${kind}-${day}.csv`,
      }
    const everything = JSON.stringify(await this.transfer.export(user), null, 2)
    const pieces = everything.split(/"recording": "([\da-f-]{36})"/)
    const name = `${APP.id}-export-${day}.json`
    if (pieces.length === 1) return { content: everything, type: 'application/json', name }
    return { content: await this.withRecordings(user.id, pieces), type: 'application/gzip', name: `${name}.gz` }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async withRecordings(userId: string, pieces: string[]): Promise<Blob> {
    const packing = new Packing()
    for (const [i, piece] of pieces.entries()) {
      packing.add(i % 2 ? await this.recordings.inFile(userId, piece) : piece)
      await packing.ready
    }
    return new Blob([await packing.whole()])
  }
}
