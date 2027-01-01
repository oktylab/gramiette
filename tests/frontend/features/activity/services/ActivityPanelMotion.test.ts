import { describe, expect, it, vi } from 'vitest'
import { ActivityPanelMotion } from '@/frontend/features/activity/services/ActivityPanelMotion'
import { openWindow } from '../../../../plugins/screen/screenWindow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the card over the map', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes to another place on a spring, and is carried at once when the ground under it moves', () => {
    openWindow()
    const [page, panel] = [document.createElement('div'), document.createElement('section')]
    page.append(panel)
    document.body.append(page)
    const motion = new ActivityPanelMotion(page, panel, () => undefined)
    const stopsAt = (half: number): { stop: 'half' | 'down'; at: number }[] => [
      { stop: 'half', at: half },
      { stop: 'down', at: half + 200 },
    ]
    motion.place({ at: 210, up: 640, stops: stopsAt(210) }, true)
    expect([panel.style.transform, panel.getAnimations().length]).toEqual(['translateY(210px)', 0])

    motion.place({ at: 410, up: 640, stops: stopsAt(210) }, false)
    expect([panel.getAnimations().length, page.style.getPropertyValue('--low')], 'it is pushed down').toEqual([1, '1'])
    motion.place({ at: 390, up: 640, stops: stopsAt(190) }, true)
    expect([panel.style.transform, panel.getAnimations().length], 'the log panel is pulled meanwhile').toEqual([
      'translateY(390px)',
      0,
    ])
    motion.place({ at: 190, up: 640, stops: stopsAt(190) }, true)
    expect([panel.style.transform, page.style.getPropertyValue('--low')], 'what it holds is seen').toEqual([
      'translateY(190px)',
      '0',
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays where it is on the screen while more or less is in it above', () => {
    openWindow().happyDOM.settings.device.prefersReducedMotion = 'no-preference'
    const [page, panel] = [document.createElement('div'), document.createElement('section')]
    page.append(panel)
    document.body.append(page)
    const motion = new ActivityPanelMotion(page, panel, () => undefined)
    const placed = (up: number): Parameters<typeof motion.place>[0] => ({
      at: up - 430,
      up,
      stops: [
        { stop: 'up', at: 0 },
        { stop: 'half', at: up - 430 },
      ],
    })
    motion.place(placed(500), true)
    motion.place(placed(560), false)
    expect([panel.style.transform, panel.getAnimations().length]).toEqual(['translateY(130px)', 0])

    const sprung = vi.spyOn(panel, 'animate')
    motion.place({ at: 0, up: 330, stops: [{ stop: 'half', at: 0 }] }, false)
    expect(panel.getAnimations().length, 'much less is in it').toBe(1)
    const [path] = sprung.mock.calls[0] ?? []
    const ends = Array.isArray(path) ? [path[0]?.transform, path.at(-1)?.transform] : []
    expect(ends, 'and it goes down from where its edge was').toEqual(['translateY(-100px)', 'translateY(0px)'])
  })
})
