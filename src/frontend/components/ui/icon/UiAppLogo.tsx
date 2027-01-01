import Image from 'next/image'
import type { ImportApp } from '@/shared/enums/activity'
import { LOOK_APP_NAMES } from '@/frontend/config/look/lookAppNames'
import type { ReactElement } from 'react'
import { UiIcon } from './UiIcon'
import { UiSigned } from './UiSigned'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiAppLogoProps {
  app: ImportApp
  isAlone?: boolean
  hasName?: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiAppLogo({ app, isAlone = false, hasName }: UiAppLogoProps): ReactElement {
  const label = isAlone ? LOOK_APP_NAMES[app] : ''
  if (hasName) return <UiSigned sign={<UiAppLogo app={app} />}>{LOOK_APP_NAMES[app]}</UiSigned>
  if (app === 'gpx')
    return (
      <span className="grid size-(--logo,24px) flex-none place-items-center rounded-circle bg-label text-[calc(var(--logo,24px)*0.66)] text-page">
        <UiIcon name="path" label={label} />
      </span>
    )
  return (
    <Image
      unoptimized
      src={app === 'gramiette' ? '/icons/icon-192.png' : `/apps/${app}.webp`}
      alt={label}
      width={24}
      height={24}
      className="size-(--logo,24px) flex-none rounded-circle"
    />
  )
}
