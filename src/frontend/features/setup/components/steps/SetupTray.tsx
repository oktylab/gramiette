import type { ReactElement } from 'react'
import { UiMarkParts } from '@/frontend/components/ui'
import { UI_EMOJI_MOVING_LOOKS } from '@/frontend/config/ui/uiEmojis'
import { SETUP_TRAY_THINGS } from '@/frontend/features/setup/config/setupTray'
import { SETUP_TRAY_LOOKS, SETUP_TRAY_TICK_LOOKS } from '@/frontend/features/setup/config/setupTrayLooks'
import { useSetupTray } from '@/frontend/features/setup/hooks/useSetupTray'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import {
  setupTrayFlat,
  setupTrayOver,
  setupTrayShade,
  setupTrayStand,
  setupTrayTurn,
  setupTrayUpright,
} from '@/frontend/features/setup/utils/setupTrayPose'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SetupTrayProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function SetupTray(_props: SetupTrayProps): ReactElement {
  const world = useSetupTray()
  const flat = setupTrayFlat()
  return (
    <div className={SETUP_TRAY_LOOKS.stage} aria-hidden="true">
      <div ref={world} className={SETUP_TRAY_LOOKS.world}>
        <UiMarkParts
          looks={{
            ticks: SETUP_TRAY_TICK_LOOKS.map((look) => uiLooks(SETUP_TRAY_LOOKS.mark, look)),
            needle: uiLooks(SETUP_TRAY_LOOKS.mark, SETUP_TRAY_LOOKS.needle),
          }}
        />
        <div data-tray="" className={SETUP_TRAY_LOOKS.tray} style={{ transform: setupTrayTurn(flat) }}>
          <div className={SETUP_TRAY_LOOKS.well} />
        </div>
        {SETUP_TRAY_THINGS.map((thing) => (
          <div
            key={thing.name}
            data-shade={thing.name}
            className={SETUP_TRAY_LOOKS.shade}
            style={{ transform: setupTrayShade(thing, flat) }}
          />
        ))}
        {SETUP_TRAY_THINGS.map((thing) => (
          <div
            key={thing.name}
            data-food={thing.name}
            className={SETUP_TRAY_LOOKS.food}
            style={{
              transform: setupTrayStand(thing, flat, setupTrayUpright()),
              transformOrigin: `${thing.foot.x * 100}% ${thing.foot.y * 100}%`,
              zIndex: setupTrayOver(thing.y),
            }}
          >
            <img className={UI_EMOJI_MOVING_LOOKS.still} src={`/emoji/${thing.name}.svg`} alt="" draggable={false} />
          </div>
        ))}
      </div>
    </div>
  )
}
