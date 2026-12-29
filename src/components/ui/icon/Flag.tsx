import Image from 'next/image'
import type { ReactElement } from 'react'

interface FlagProps {
  /** ISO code; the files are those of country-flag-icons */
  country: string
  /** nothing where its name stands beside it */
  label?: string
  className?: string
}

export function Flag({ country, label = '', className = '' }: FlagProps): ReactElement {
  return (
    <Image
      unoptimized
      src={`/flags/${country}.svg`}
      alt={label}
      width={21}
      height={14}
      className={`flag ${className}`}
    />
  )
}
