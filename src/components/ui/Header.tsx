'use client'
import { useRouter } from 'next/navigation'
import type { ReactElement, ReactNode } from 'react'
import { goBack } from '@/page/gestures/goBack'
import { Icon } from './Icon'

interface Back {
  label: string
  /** where Back leads when there is no history */
  to: string
}

interface HeaderProps {
  title: ReactNode
  sub?: ReactNode
  /** beside the title, at the end */
  right?: ReactNode
  /** of a page inside another one */
  back?: Back
}

export function Header({ title, sub, right, back }: HeaderProps): ReactElement {
  const router = useRouter()
  const button = ({ label, to }: Back): ReactElement => (
    <button
      type="button"
      className="iconbtn hdr-back"
      data-back={to}
      aria-label={label}
      onClick={() => goBack(router, to)}
    >
      <Icon name="chevronLeft" />
    </button>
  )
  return (
    <header className={back ? 'hdr in' : 'hdr'}>
      {back && button(back)}
      <div className="hdr-m">
        <h1>{title}</h1>
        {sub && <div className="sub">{sub}</div>}
      </div>
      {right && <div className="hdr-r">{right}</div>}
    </header>
  )
}
