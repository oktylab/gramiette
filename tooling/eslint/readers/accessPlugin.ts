import type { TSESLint } from '@typescript-eslint/utils'
import vitals from 'eslint-config-next/core-web-vitals'
import { z } from 'zod'
import { NEED_CONTENT } from '../config/access'
import { onlyFilled } from './frames'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AccessPlugin {
  strict: TSESLint.FlatConfig.Rules
  filled: Record<string, TSESLint.LooseRuleDefinition>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function accessPlugin(): AccessPlugin {
  const [plugin] = vitals.flatMap(({ plugins }) => plugins?.['jsx-a11y'] ?? [])
  const { rules, flatConfigs } = z
    .object({
      rules: z.record(z.string(), z.custom<TSESLint.RuleModule<string, unknown[]>>()),
      flatConfigs: z.object({ strict: z.object({ rules: z.custom<TSESLint.FlatConfig.Rules>() }) }),
    })
    .parse(plugin)
  const mine = Object.entries(rules).filter(([name]) => name in NEED_CONTENT)
  return {
    strict: Object.fromEntries(
      Object.entries(flatConfigs.strict.rules).filter(([name]) => !(name.replace('jsx-a11y/', '') in NEED_CONTENT)),
    ),
    filled: Object.fromEntries(mine.map(([name, rule]) => [name, onlyFilled(rule)])),
  }
}
