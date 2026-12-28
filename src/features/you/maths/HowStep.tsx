import { type ReactElement, type ReactNode, useState } from 'react'
import { InfoSheet, Row } from '@/components/ui'
import type { WikiSlug } from '@/components/wiki/slugs.gen'
import { TISSUE } from '@/config/energy/tissue'
import { useApp } from '@/page/app/useApp'

interface HowStepProps {
  id: 'resting' | 'activity' | 'training' | 'learned' | 'follow' | 'pace'
  value: string
  /** what the number is made of, in the sheet */
  basis?: ReactNode
  wiki: WikiSlug
}

// One number of the sum; a tap explains it.
export function HowStep({ id, value, basis, wiki }: HowStepProps): ReactElement {
  const { t, fmt } = useApp()
  const [isOpen, setIsOpen] = useState(false)
  const title = t(`you.how.${id}`)
  return (
    <>
      <Row title={title} value={<span className="num">{value}</span>} chevron onClick={() => setIsOpen(true)} />
      {isOpen && (
        <InfoSheet title={title} wiki={wiki} more={t('you.readMore')} onClose={() => setIsOpen(false)}>
          {basis && <div className="text-label">{basis}</div>}
          <p>{t(`you.how.${id}.info`, { kcal: fmt.energy(TISSUE.fatKcal) })}</p>
        </InfoSheet>
      )}
    </>
  )
}
