import { STORAGE_KEYS } from '@/frontend/config/storageKeys'
import { RecorderStepsSaid } from '@/frontend/schemas/recorder/recorderSteps'
import { EventListeners } from '@/frontend/services/events/EventListeners'
import { hasPlugin } from '@/frontend/services/phone/phoneBridge'
import { StorageStoredValue } from '@/frontend/services/storage/StorageStoredValue'
import { recorder } from '@/frontend/services/recorder/Recorder'
import type { RecorderAllowed } from '@/frontend/services/recorder/recorderPlaces'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class ActivitySteps {
  private readonly stored = new StorageStoredValue(STORAGE_KEYS.steps, RecorderStepsSaid)
  private readonly listeners = new EventListeners()
  readonly subscribe = this.listeners.subscribe

  readonly now = (): RecorderAllowed => (hasPlugin('Recorder') ? this.stored.get().allowed : 'absent')

  readonly watch = (): (() => void) => {
    this.look()
    document.addEventListener('visibilitychange', this.look)
    return () => document.removeEventListener('visibilitychange', this.look)
  }

  readonly wake = async (): Promise<void> => {
    const { places } = recorder
    if ((await places.allowed('steps')) === 'no') return places.openSettings()
    await places.ask('steps')
    this.look()
  }

  private readonly look = (): void => {
    void recorder.places.allowed('steps').then((allowed) => {
      this.stored.set({ allowed })
      this.listeners.tell()
    })
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const activitySteps = new ActivitySteps()
