import { type ReactElement, useState } from 'react'
import { Icon } from '@/components/ui'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'

interface LightButtonProps {
  /** answers false when the light did not change */
  onSwitch: (isOn: boolean) => Promise<boolean>
}

export function LightButton({ onSwitch }: LightButtonProps): ReactElement {
  const { t } = useApp()
  const [isOn, setIsOn] = useState(false)

  async function change(): Promise<void> {
    if (await onSwitch(!isOn)) return setIsOn(!isOn)
    const isKnown = 'torch' in navigator.mediaDevices.getSupportedConstraints()
    toast(t(isKnown ? 'food.camera.noLight' : 'food.camera.browserLight'), { bad: true })
  }

  return (
    <button
      type="button"
      className={isOn ? 'scan-b on' : 'scan-b'}
      aria-label={t('food.camera.light')}
      aria-pressed={isOn}
      onClick={() => void change()}
    >
      <Icon name="flashlight" fill={isOn} />
    </button>
  )
}
