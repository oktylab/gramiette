import type { ReactElement } from 'react'

export interface Fact {
  name: string
  value: string
  unit?: string
  /** beside the name, smaller: what may still come to it */
  more?: string | undefined
}

interface FactsProps {
  /** what is not known is left out */
  facts: (Fact | null)[]
  /** the first one is read at arm's length */
  isLive?: boolean
  /** nothing is counted now */
  isQuiet?: boolean
}

// The numbers of the card, each under its name, all in the same three columns. The first three matter most.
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
