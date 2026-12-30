import Image from 'next/image'
import type { ReactElement } from 'react'
import { IMPORT_APP_NAMES, type ImportApp } from '@/config/importApps'
import { Icon } from './Icon'

interface AppLogoProps {
  app: ImportApp
  isAlone?: boolean
}

export function AppLogo({ app, isAlone = false }: AppLogoProps): ReactElement {
  const label = isAlone ? IMPORT_APP_NAMES[app] : ''
  if (app === 'gpx')
    return (
      <span className="applogo">
        <Icon name="path" label={label} />
      </span>
    )
  return <Image unoptimized src={`/apps/${app}.webp`} alt={label} width={24} height={24} className="applogo" />
}
