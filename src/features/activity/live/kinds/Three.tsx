import type { ReactElement } from 'react'

// Numbers side by side, each with its name under it.
export function Three({ facts }: { facts: { value: string; name: string }[] }): ReactElement {
  return (
    <dl className="act-three num" data-seen>
      {facts.map(({ value, name }) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
