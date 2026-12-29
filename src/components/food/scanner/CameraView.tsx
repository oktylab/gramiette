import { type ReactElement, type ReactNode, type RefObject, useEffect, useEffectEvent, useRef, useState } from 'react'
import { Camera, type CameraError } from './Camera'
import { LightButton } from './LightButton'
import { NoCamera } from './NoCamera'
import type { OnCode } from './readCodes'
import { TurnButton } from './TurnButton'

interface CameraViewProps {
  label: string
  video: RefObject<HTMLVideoElement | null>
  /** for a barcode; left out, nothing is read */
  onCode?: OnCode
  /** under the reason why there is no picture */
  note?: ReactNode
  /** on the picture */
  children?: ReactNode
}

// The camera of a browser. ScanActivity.java has the same two buttons on its picture.
export function CameraView({ label, video, onCode, note, children }: CameraViewProps): ReactElement {
  const camera = useRef<Camera>(null)
  const [error, setError] = useState<CameraError | null>(null)
  const [isFront, setIsFront] = useState(false)
  const [hasSeveral, setHasSeveral] = useState(false)
  const isReading = !!onCode
  const tell = useEffectEvent<OnCode>((code, format) => onCode?.(code, format))

  useEffect(() => {
    if (error || !video.current) return
    const started = new Camera()
    camera.current = started
    const read: OnCode = (code, format) => tell(code, format)
    const start = { video: video.current, isFront, onCode: isReading ? read : undefined }
    void started.start(start).then(async (reason) => {
      // The list of cameras is complete only once one is allowed.
      const devices = reason ? [] : await navigator.mediaDevices.enumerateDevices().catch(() => [])
      if (started.isStopped) return
      setError(reason)
      setHasSeveral(devices.filter(({ kind }) => kind === 'videoinput').length > 1)
    })
    return () => started.stop()
  }, [error, isFront, isReading, video])

  if (error) return <NoCamera error={error} onRetry={() => setError(null)} note={note} />
  return (
    <div className={isFront ? 'scan front' : 'scan'}>
      <video ref={video} playsInline muted aria-label={label} />
      {!isFront && <LightButton onSwitch={async (isOn) => camera.current?.light(isOn) ?? false} />}
      {hasSeveral && <TurnButton onClick={() => setIsFront(!isFront)} />}
      {children}
    </div>
  )
}
