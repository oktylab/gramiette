import { z } from 'zod'
import { MacroTargets, TargetReasons } from '@/domain/targets'

export const RuledTargets = z.object({ targets: MacroTargets, reasons: TargetReasons })

export type RuledTargets = z.infer<typeof RuledTargets>
