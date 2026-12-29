import { profile, type ProfileInput } from '@/contracts/profile'
import { targets } from '@/contracts/targets'
import type { MacroTargets, TargetSource } from '@/domain/targets'
import { TODAY } from '../../plugins/clock'
import { it as base } from '../../plugins/it'

/** `query`: today; `save(set, source)`: targets from today on; `correct(facts)`: what becomes of the target */
export const it = base
  .extend('query', { date: TODAY })
  .extend(
    'save',
    ({ app }) =>
      (set: MacroTargets, source?: TargetSource) =>
        app.ask(targets.save, { body: { effectiveFrom: TODAY, targets: set, source } }),
  )
  .extend('correct', ({ app, query }) => async (facts: ProfileInput) => {
    const { target } = await app.ask(profile.correct, { query, body: facts })
    return target
  })
