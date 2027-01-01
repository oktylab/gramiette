import { type ReactElement, type ReactNode, type RefObject, useEffect, useEffectEvent, useRef, useState } from 'react'
import { FOOD_CAMERA_LOOKS } from '@/frontend/config/foods/foodLooks'
import { useApp } from '@/frontend/hooks/app/useApp'
import { PictureCamera, type PictureCameraError } from '@/frontend/services/pictures/PictureCamera'
import type { PictureOnCode } from '@/frontend/services/pictures/pictureReadCodes'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { FoodCameraButton } from './FoodCameraButton'
import { FoodLightButton } from './FoodLightButton'
import { FoodNoCamera } from './FoodNoCamera'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodCameraViewProps {
  look: keyof typeof FOOD_CAMERA_LOOKS
  label: string
  video: RefObject<HTMLVideoElement | null>
  onCode?: PictureOnCode
  note?: ReactNode
  children?: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodCameraView(props: FoodCameraViewProps): ReactElement {
  const { look, label, video, onCode, note, children } = props
  const { t } = useApp()
  const camera = useRef<PictureCamera>(null)
  const [error, setError] = useState<PictureCameraError | null>(null)
  const [isFront, setIsFront] = useState(false)
  const [hasSeveral, setHasSeveral] = useState(false)
  const isReading = !!onCode
  const tell = useEffectEvent<PictureOnCode>((code, format) => onCode?.(code, format))
  useEffect(() => {
    if (error || !video.current) return
    const started = new PictureCamera()
    camera.current = started
    const read: PictureOnCode = (code, format) => tell(code, format)
    const start = { video: video.current, isFront, onCode: isReading ? read : undefined }
    void started.start(start).then(async (reason) => {
      const devices = reason ? [] : await navigator.mediaDevices.enumerateDevices().catch(() => [])
      if (started.isStopped) return
      setError(reason)
      setHasSeveral(devices.filter(({ kind }) => kind === 'videoinput').length > 1)
    })
    return () => started.stop()
  }, [error, isFront, isReading, video])
  if (error) return <FoodNoCamera error={error} onRetry={() => setError(null)} note={note} />
  return (
    <div className={uiLooks('relative w-full overflow-hidden rounded-card bg-black', FOOD_CAMERA_LOOKS[look])}>
      <video
        ref={video}
        className={uiLooks('size-full object-cover', isFront && '-scale-x-100')}
        playsInline
        muted
        aria-label={label}
      />
      {!isFront && <FoodLightButton turn={async (isOn) => camera.current?.light(isOn) ?? false} />}
      {hasSeveral && (
        <FoodCameraButton
          look="turn"
          icon="cameraRotate"
          label={t('food.camera.turn')}
          onClick={() => setIsFront(!isFront)}
        />
      )}
      {children}
    </div>
  )
}
