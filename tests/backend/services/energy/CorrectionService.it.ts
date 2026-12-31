import type { TargetSource } from '@/shared/enums/energy'
import { profile, type ProfileInput } from '@/shared/schemas/profile/profile'
import { targets, type MacroTargets } from '@/shared/schemas/energy/targets'
import { TODAY } from '../../../plugins/clock'
import { it as base } from '../../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const it = base
  .extend('query', { date: TODAY })
  .extend(
    'save',
    ({ app }) =>
      (set: MacroTargets, source?: TargetSource) =>
        app.ask(targets.save, { params: { date: TODAY }, body: { targets: set, source } }),
  )
  .extend('correct', ({ app, query }) => async (facts: ProfileInput) => {
    const { target } = await app.ask(profile.correct, { query, body: facts })
    return target
  })
