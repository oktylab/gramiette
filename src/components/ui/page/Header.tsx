'use client'
import type { ReactElement, ReactNode } from 'react'
import { Later } from '@/components/ui/wait/Later'
import { BackButton, type BackButtonProps } from './BackButton'

interface HeaderProps {
  title: ReactNode
  sub?: ReactNode
  /** beside the title, at the end */
  right?: ReactNode
  /** of a page inside another one */
  back?: BackButtonProps
}

export function Header({ title, sub, right, back }: HeaderProps): ReactElement {
  return (
    <header className={back ? 'hdr in' : 'hdr'}>
      {back && <BackButton {...back} />}
      <div className="hdr-m">
        <h1>
          <Later>{title}</Later>
        </h1>
        {sub && <div className="sub">{sub}</div>}
      </div>
      {right && (
        <div className="hdr-r">
          <Later>{right}</Later>
        </div>
      )}
    </header>
  )
}
