import type { ReactElement } from 'react'
import { MAP_CREDITS } from '@/config/map'

// Who made the map, as its licences ask for.
export function MapCredit(): ReactElement {
  return (
    <p className="act-credit">
      <span>©</span>
      {MAP_CREDITS.map(({ text, href }) => (
        <a key={href} href={href} target="_blank" rel="noreferrer">
          {text}
        </a>
      ))}
    </p>
  )
}
