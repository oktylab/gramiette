////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const SETUP_TRAY_LOOKS = {
  stage:
    '@container-size pointer-events-none -mx-20 grid h-[clamp(200px,calc(100dvh-260px-11.25rem-env(safe-area-inset-top,0px)),min(90vw,400px))] w-[min(100vw,520px)] place-items-center',
  world:
    '@container pointer-events-auto relative isolate aspect-360/316 w-[min(100cqw,calc(100cqh*360/316))] touch-pan-y select-none [--one:calc(100cqw/360)] *:pointer-events-none *:absolute',
  mark: 'top-[64.42%] left-[30.69%] z-2 aspect-square w-[38.62%]',
  needle: 'origin-[50%_74.61%] text-label will-change-transform',
  tray: 'top-[-6.33%] left-[7.78%] z-3 aspect-square w-[84.44%] rounded-circle bg-tray-rim [box-shadow:0_calc(var(--one)*4)_0_0_var(--color-tray-side),0_calc(var(--one)*9)_0_calc(var(--one)*-0.4)_var(--color-tray-side),0_calc(var(--one)*14)_0_calc(var(--one)*-1.6)_var(--color-tray-side),0_calc(var(--one)*18)_0_calc(var(--one)*-3.4)_color-mix(in_oklab,var(--color-tray-side),var(--color-tray-side-2)),0_calc(var(--one)*22)_0_calc(var(--one)*-6)_var(--color-tray-side-2),0_calc(var(--one)*26)_0_calc(var(--one)*-9.5)_color-mix(in_oklab,var(--color-tray-side-2),var(--color-tray-side-3)),0_calc(var(--one)*29)_0_calc(var(--one)*-14)_var(--color-tray-side-3)] will-change-transform',
  well: 'absolute inset-[2.96%] rounded-circle bg-tray-well [box-shadow:inset_0_calc(var(--one)*9)_0_var(--color-tray-wall),inset_0_calc(var(--one)*22)_calc(var(--one)*26)_calc(var(--one)*-14)_var(--color-tray-deep)]',
  shade:
    'top-0 left-0 z-4 aspect-square w-[17.78%] rounded-circle bg-[radial-gradient(closest-side,var(--color-tray-shade)_35%,transparent)] will-change-transform',
  food: 'group/emoji top-0 left-0 aspect-square w-[26.67%] will-change-transform',
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const SETUP_TRAY_TICK_LOOKS = ['fill-tick-out', 'fill-tick-mid', 'fill-tick-in'] as const
