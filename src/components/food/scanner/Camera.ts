import { type OnCode, readCodes, type StopReading } from './readCodes'

export type CameraError = 'denied' | 'unavailable' | 'insecure'

interface Start {
  video: HTMLVideoElement
  /** the camera on the side of the screen */
  isFront: boolean
  /** left out, nothing is read */
  onCode?: OnCode | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The camera of a browser. It is on from start() to stop(), and each start needs a new one.
export class Camera {
  isStopped = false
  private stream: MediaStream | undefined
  private stopReading: StopReading | undefined

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Answers why there is no picture, or null when there is one.
  async start({ video, isFront, onCode }: Start): Promise<CameraError | null> {
    const opened = await openStream(isFront)
    if (typeof opened === 'string') return opened
    this.stream = opened
    video.srcObject = opened
    // Without a gesture some browsers refuse to play; the first frame is there all the same.
    if (!this.isStopped) await video.play().catch(() => undefined)
    if (onCode && !this.isStopped) this.stopReading = await readCodes(video, opened, onCode)
    // Closed while the person was asked for permission, or before the reader was there.
    if (this.isStopped) this.stop()
    return null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  stop(): void {
    this.isStopped = true
    this.stopReading?.()
    this.stream?.getTracks().forEach((track) => track.stop())
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Answers whether it has a lamp. Chrome alone knows: another browser says yes to the change and does nothing.
  async light(isOn: boolean): Promise<boolean> {
    const track = this.stream?.getVideoTracks()[0]
    if (!track?.getCapabilities().torch) return false
    return track.applyConstraints({ advanced: [{ torch: isOn }] }).then(
      () => true,
      () => false,
    )
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function openStream(isFront: boolean): Promise<MediaStream | CameraError> {
  if (!window.isSecureContext) return 'insecure'
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: isFront ? 'user' : 'environment' }, width: { ideal: 1280 } },
      audio: false,
    })
  } catch (error) {
    const isRefused = error instanceof DOMException && ['NotAllowedError', 'SecurityError'].includes(error.name)
    return isRefused ? 'denied' : 'unavailable'
  }
}
