import type { ReactElement } from 'react'
import { Ruler } from '@/components/ui'
import { CM_PER_IN } from '@/domain/units'
import { useApp } from '@/page/app/useApp'
import { INCHES } from '@/components/body/feet'
import { LEAST, MOST } from './HeightRuler.const'

// In cm, or in inches with a number at every foot.
export function HeightRuler({ cm, onChange }: { cm: number; onChange: (cm: number) => void }): ReactElement {
  const { user } = useApp()
  if (user.unitSystem !== 'imperial')
    return <Ruler value={cm} min={LEAST} max={MOST} step={1} show={String} onChange={onChange} />
  return (
    <Ruler
      value={cm / CM_PER_IN}
      min={Math.ceil(LEAST / CM_PER_IN)}
      max={Math.floor(MOST / CM_PER_IN)}
      step={1}
      ten={INCHES}
      show={(at) => `${at / INCHES}′`}
      onChange={(at) => onChange(at * CM_PER_IN)}
    />
  )
}
