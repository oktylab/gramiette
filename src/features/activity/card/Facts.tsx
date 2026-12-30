import type { ReactElement } from 'react'

export interface Fact {
  name: string
  value: string
  unit?: string
  more?: string | undefined
}

interface FactsProps {
  facts: (Fact | null)[]
  isLive?: boolean
  isQuiet?: boolean
}

export function Facts({ facts, isLive = false, isQuiet = false }: FactsProps): ReactElement {
  const look = ['act-facts num', isLive && 'live', isQuiet && 'quiet'].filter(Boolean).join(' ')
  return (
    <dl className={look} data-seen>
      {facts.map(
        (fact) =>
          fact && (
            <div key={fact.name}>
              <dt>
                {fact.name}
                {fact.more && <i>{fact.more}</i>}
              </dt>
              <dd>
                {fact.value}
                {fact.unit && <small>{fact.unit}</small>}
              </dd>
            </div>
          ),
      )}
    </dl>
  )
}
