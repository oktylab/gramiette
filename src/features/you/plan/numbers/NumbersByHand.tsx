import Link from 'next/link'
import { type ReactElement, useState } from 'react'
import { Empty, FormFoot, Section } from '@/components/ui'
import { targets } from '@/contracts/targets'
import type { MacroTargets } from '@/domain/targets'
import { ask } from '@/page/api/ask'
import { useChange } from '@/page/api/useChange'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { MAIN_TARGETS, MORE_TARGETS } from './targetFields'
import { TargetRow } from './TargetRow'

// Who tells nothing about themselves types their numbers, and nothing is worked out.
export function NumbersByHand({ base }: { base: MacroTargets }): ReactElement {
  const { t } = useApp()
  const change = useChange()
  const { saving, save } = useSave()
  const [draft, setDraft] = useState(base)
  const put = (numbers: MacroTargets): Promise<unknown> =>
    ask(targets.save, { body: { effectiveFrom: localISO(), targets: numbers } })
  const saveAll = (): Promise<void> =>
    save(async () => {
      const undo = base.energy === undefined ? undefined : () => put(base)
      await change({ changed: targets, work: () => put(draft), done: t('you.plan.changed'), undo })
    })
  return (
    <>
      <Empty
        icon="target"
        title={t('you.goal.facts')}
        action={
          <Link href="/welcome?from=settings" className="btn primary">
            {t('you.goal.setup')}
          </Link>
        }
      />
      <Section title={t('you.plan.numbers')}>
        {[...MAIN_TARGETS, ...MORE_TARGETS].map((field) => (
          <TargetRow
            key={field}
            field={field}
            value={draft[field]}
            onChange={(value) => setDraft({ ...draft, [field]: value })}
          />
        ))}
      </Section>
      {JSON.stringify(draft) !== JSON.stringify(base) && (
        <FormFoot>
          <button type="button" className="btn primary" disabled={saving} onClick={() => void saveAll()}>
            {t('you.save')}
          </button>
        </FormFoot>
      )}
    </>
  )
}
