import { APP } from '@/config/app'
import type { Imported } from '@/contracts/dataFiles'
import { Service } from '@/core/Service'
import type { DataFile } from '@/domain/dataFile'
import { dayOf } from '@/domain/days'
import type { Profile } from '@/models/profiles'
import { CsvService } from './CsvService'
import { TransferService } from './TransferService'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class DataFileService extends Service {
  private readonly tables = this.scope.use(CsvService)
  private readonly transfer = this.scope.use(TransferService)

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async export(user: Profile, { format, kind }: { format?: string | undefined; kind: string }): Promise<DataFile> {
    const day = dayOf(new Date())
    if (format === 'csv')
      return {
        content: await this.tables.export(user.id, kind),
        type: 'text/csv',
        name: `${APP.file}-${kind}-${day}.csv`,
      }
    const everything = await this.transfer.export(user)
    return {
      content: JSON.stringify(everything, null, 2),
      type: 'application/json',
      name: `${APP.file}-export-${day}.json`,
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  import(userId: string, input: unknown): Promise<Imported> {
    return this.transfer.import(userId, input)
  }
}
