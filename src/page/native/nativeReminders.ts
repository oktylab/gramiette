import { reminders } from '@/contracts/reminders'
import { ask } from '@/page/api/ask'
import { callNative, hasPlugin } from './native'

const PLUGIN = 'LocalNotifications'

// The ids of our notifications have a range of their own, so that a new plan only takes away what is ours.
export const REMINDER_ID_BASE = 4_200_000
const ID_SPAN = 1000
// Outside of that range: shown at once and never part of the plan.
const NOW_ID = REMINDER_ID_BASE + ID_SPAN

export interface Planned {
  at: string
  title: string
  body: string
}

interface Notification {
  id: number
  title: string
  body: string
  schedule: { at: string; allowWhileIdle: true }
  /** an exact alarm the phone does not allow makes the plugin open the settings of the system */
  isExactNotification?: false
}

export const remindersAvailable = (): boolean => hasPlugin(PLUGIN)

export const isOurReminder = (id: number): boolean => id >= REMINDER_ID_BASE && id < REMINDER_ID_BASE + ID_SPAN

export type Permission = 'granted' | 'denied' | 'prompt'

interface Display {
  display: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function plugin<Answer>(method: string, input?: object): Promise<Answer> {
  return callNative<Answer>(PLUGIN, method, input)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function reminderPermission(): Promise<Permission> {
  const { display } = await plugin<Display>('checkPermissions')
  return display === 'granted' || display === 'denied' ? display : 'prompt'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function askForReminders(): Promise<boolean> {
  return (await plugin<Display>('requestPermissions')).display === 'granted'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function notifyNow(title: string, body: string): Promise<void> {
  await plugin('schedule', { notifications: [{ id: NOW_ID, title, body }] })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function toNotifications(planned: Planned[], exact: boolean): Notification[] {
  return planned.slice(0, ID_SPAN).map(({ at, title, body }, index) => ({
    id: REMINDER_ID_BASE + index,
    title,
    body,
    schedule: { at, allowWhileIdle: true },
    ...(!exact && { isExactNotification: false }),
  }))
}

// Yes, unless Android says otherwise: an older app does not know the question.

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function mayBeExact(): Promise<boolean> {
  const answer = await plugin<{ exact_alarm?: string }>('checkExactNotificationSetting').catch(() => null)
  return (answer?.exact_alarm || 'granted') === 'granted'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function takeAway(): Promise<void> {
  const { notifications: waiting = [] } = await plugin<{ notifications?: { id: number }[] }>('getPending')
  const old = waiting.flatMap(({ id }) => (isOurReminder(id) ? [{ id }] : []))
  if (old.length) await plugin('cancel', { notifications: old })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class ReminderPlan {
  private running: Promise<void> | null = null
  private isOutdated = false

  // Never throws. Asked while it runs, it runs once more after that.
  readonly sync = (): Promise<void> => {
    if (!remindersAvailable()) return Promise.resolve()
    this.isOutdated = true
    this.running ??= this.syncUntilCurrent()
    return this.running
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async syncUntilCurrent(): Promise<void> {
    while (this.isOutdated) {
      this.isOutdated = false
      // a refused plan: the page of the notifications says when they are blocked
      await this.replace().catch(() => null)
    }
    this.running = null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private async replace(): Promise<void> {
    const { items } = await ask(reminders.list, {})
    await takeAway()
    if (!items.length || (await reminderPermission()) !== 'granted') return
    await plugin('schedule', { notifications: toNotifications(items, await mayBeExact()) })
  }
}

// Replaces what Android has scheduled with what the engine plans now.
export const syncReminders = new ReminderPlan().sync
