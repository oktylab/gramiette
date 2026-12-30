import { activities } from '@/contracts/activities'
import { foundActivities } from './foundActivities'
import { readFtb } from './readFtb'
import { readGpx } from './readGpx'
import type { Source } from './Source'

const ZIP = 'application/zip,application/x-zip-compressed,application/octet-stream'

export const SOURCES: Source[] = [
  {
    app: 'fitotrack',
    brings: 'you.import.activities',
    types: `.ftb,${ZIP}`,
    changed: activities,
    read: async (file) => {
      const routes = await readFtb(file)
      return routes && foundActivities(routes, 'fitotrack')
    },
  },
  {
    app: 'gpx',
    brings: 'you.import.routes',
    types: `.gpx,.zip,application/gpx+xml,application/xml,text/xml,${ZIP}`,
    changed: activities,
    read: async (file) => {
      const routes = await readGpx(file)
      return routes && foundActivities(routes, 'gpx')
    },
  },
]
