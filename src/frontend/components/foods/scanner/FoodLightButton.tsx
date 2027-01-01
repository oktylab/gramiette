import { type ReactElement, useState } from 'react'
import { useApp } from '@/frontend/hooks/app/useApp'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { FoodCameraButton } from './FoodCameraButton'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodLightButtonProps {
  turn: (isOn: boolean) => Promise<boolean>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodLightButton({ turn }: FoodLightButtonProps): ReactElement {
  const { t } = useApp()
  const [isOn, setIsOn] = useState(false)

  async function change(): Promise<void> {
    if (await turn(!isOn)) return setIsOn(!isOn)
    const isKnown = 'torch' in navigator.mediaDevices.getSupportedConstraints()
    noticeToasts.show(t(isKnown ? 'food.camera.noLight' : 'food.camera.browserLight'), { bad: true })
  }

  return (
    <FoodCameraButton
      look="light"
      icon="flashlight"
      label={t('food.camera.light')}
      isOn={isOn}
      onClick={() => void change()}
    />
  )
}
