import { type ShellLogEntry, shellLogJoined, shellLogRead } from '@/frontend/features/shell/utils/shellLogRead'
import { EventListeners } from '@/frontend/services/events/EventListeners'
import { logPlacesHere } from '@/frontend/services/log/logPlacesHere'
import { SHELL_LOG } from '@/frontend/features/shell/config/shellLog'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ShellLogHeard {
  key: number
  entry: ShellLogEntry
  asked: unknown
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class ShellLogLines {
  private readonly listeners = new EventListeners()
  private rows: ShellLogHeard[] = []
  private heard: ShellLogHeard[] = []
  private count = 0
  private frame = 0
  private isStill = false
  private list: HTMLElement | null = null
  private up = 0
  readonly subscribe = this.listeners.subscribe

  readonly now = (): ShellLogHeard[] => this.rows

  readonly isHeld = (): boolean => this.isStill

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  start(): () => void {
    let stop: (() => void) | null = null
    let isOver = false
    this.heard = []
    this.isStill = false
    this.show()
    const follow = async (): Promise<void> => {
      const places = await logPlacesHere()
      if (isOver || stop || document.hidden) return
      this.heard = []
      stop = places.follow(this.hear)
    }
    const turn = (): void => {
      if (!document.hidden) return void follow()
      stop?.()
      stop = null
    }
    document.addEventListener('visibilitychange', turn)
    void follow()
    return () => {
      isOver = true
      document.removeEventListener('visibilitychange', turn)
      cancelAnimationFrame(this.frame)
      stop?.()
    }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  watch(list: HTMLElement): () => void {
    this.list = list
    this.up = 0
    list.addEventListener('scroll', this.scrolled, { passive: true })
    return () => {
      list.removeEventListener('scroll', this.scrolled)
      this.list = null
    }
  }

  readonly goToEnd = (): void => {
    if (!this.isStill) return
    this.isStill = false
    this.up = 0
    this.show()
    if (this.list) this.list.scrollTop = 0
  }

  private readonly scrolled = (): void => {
    const up = -(this.list?.scrollTop ?? 0)
    const isGoingDown = up < this.up
    this.up = up
    if (up <= 1 || (isGoingDown && up <= SHELL_LOG.endPx)) return this.goToEnd()
    if (this.isStill) return
    this.isStill = true
    this.listeners.tell()
  }

  private readonly hear = (lines: string): void => {
    for (const line of lines.split('\n')) if (line) this.take(shellLogRead(line))
    this.heard = this.heard.slice(-SHELL_LOG.lines)
    if (!this.isStill) this.frame ||= requestAnimationFrame(this.show)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private take(entry: ShellLogEntry): void {
    const { id, now } = entry
    const at = id && now ? this.heard.findLastIndex((row) => row.asked === id) : -1
    const asked = this.heard[at]
    if (asked) this.heard[at] = { ...asked, entry: shellLogJoined(asked.entry, entry) }
    else this.heard.push({ key: (this.count += 1), entry, asked: now === 'asked' && id })
  }

  private readonly show = (): void => {
    this.frame = 0
    this.rows = this.heard.toReversed()
    this.listeners.tell()
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const shellLogLines = new ShellLogLines()
