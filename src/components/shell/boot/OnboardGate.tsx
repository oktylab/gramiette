'use client'
import { useRouter } from 'next/navigation'
import { type ReactElement, type ReactNode, useEffect } from 'react'
import { useApp } from '@/page/app/useApp'

// The first start goes to the setup. The screens wait, so that nobody sees an empty Today first.
export function OnboardGate({ children }: { children: ReactNode }): ReactElement {
  const { onboarded } = useApp().user.settings
  const { replace } = useRouter()
  useEffect(() => {
    if (!onboarded) replace('/welcome')
  }, [onboarded, replace])
  return <>{onboarded && children}</>
}
