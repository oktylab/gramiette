import { EXPORT_GPX } from '@/frontend/config/export/exportGpx'
import { durationText, resultText, titleOf, wentAs } from '@/frontend/utils/activity/activityText'
import type { FormatWayText } from '@/frontend/utils/format/formatWayText'
import type { T } from '@/shared/i18n/language/translator'
import type { ActivityLine } from '@/shared/schemas/activity/activities'
import type { ExportGpxNames } from './exportGpx'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function exportGpxNames(line: ActivityLine, t: T, way: FormatWayText): ExportGpxNames {
  const climb = line.climbM === null ? [] : [`${t('activity.fact.climb')} ${way.height(line.climbM)}`]
  return {
    name: titleOf(line, t),
    desc: [resultText(line, way), durationText(line.seconds, t), ...climb].join(', '),
    type: EXPORT_GPX.types[wentAs(line)],
  }
}
