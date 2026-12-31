import { APP } from '@/shared/config/system/app'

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

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async export(user: Profile, { format, kind }: Read<typeof dataFiles.export>['query']): Promise<DataFile> {
    const day = dayOf(new Date())
    if (format === 'csv')
      return {
        content: await this.tables.export(user.id, kind),
        type: 'text/csv',
        name: `${APP.id}-${kind}-${day}.csv`,
      }
    const everything = await this.transfer.export(user)
    return {
      content: JSON.stringify(everything, null, 2),
      type: 'application/json',
      name: `${APP.id}-export-${day}.json`,
    }
  }
}
