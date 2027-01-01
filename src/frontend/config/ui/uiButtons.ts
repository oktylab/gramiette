////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_BUTTON_LOOK =
  'inline-flex items-center justify-center rounded-pill text-center move-control disabled:pointer-events-none disabled:opacity-40 pressed:scale-97'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_BUTTON_LOOKS = {
  plain: 'bg-button font-(--weight,650) text-on-soft',
  primary: 'bg-accent font-(--weight,650) text-on-accent [--color-press:var(--color-press-on)]',
  danger: 'bg-danger font-(--weight,650) text-on-danger [--color-press:var(--color-press-on)]',
  bare: 'font-(--weight,600) text-on-soft',
  dim: 'font-(--weight,600) text-label-2',
  dangerBare: 'font-600 text-danger',
  aside: '-me-16 font-600 text-on-soft',
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_BUTTON_SIZE_LOOKS = {
  large: 'min-h-control-l w-full gap-8 px-22 py-12 text-17/1.25 tracking-12 [--icon:1.25rem]',
  fit: 'min-h-control-m gap-8 px-24 py-12 text-17/1.25 tracking-12 [--icon:1.25rem]',
  roomy: 'min-h-control-l gap-8 px-26 py-12 text-17/1.25 tracking-12 [--icon:1.25rem]',
  pair: 'min-h-control-m w-full gap-8 px-8 py-12 text-16/1.25 tracking-12 [--icon:1.25rem]',
  medium:
    'relative min-h-control-m flex-none gap-6 px-24 py-8 text-15/1.25 tracking-12 [--icon:1.0625rem] after:absolute after:inset-x-0 after:-inset-y-4',
  small:
    'relative min-h-control-s flex-none gap-6 px-16 py-8 text-15/1.25 tracking-12 [--icon:1.0625rem] after:absolute after:inset-x-0 after:-inset-y-4',
  tall: 'h-64 w-full min-w-0 px-12 text-20/1.1 [--weight:700]',
  share: 'min-h-44 min-w-max flex-[1_1_0] gap-7 px-12 py-8 text-15 [--weight:600]',
  word: 'min-h-44 flex-none px-12 text-16 [--weight:550]',
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_ICON_BUTTON_LOOK =
  'flex flex-none items-center justify-center rounded-circle move-round before:absolute disabled:opacity-35 pressed:scale-94'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_ICON_BUTTON_LOOKS = {
  bare: 'relative size-control-s text-20 text-label-2 before:-inset-4',
  small: 'relative size-32 text-17 text-label-2 before:-inset-8',
  plus: 'relative -me-11 size-control-s text-24 text-label before:-inset-4',
  round: 'relative size-control-s bg-soft text-20 text-on-soft before:-inset-4',
  main: 'relative size-control-l bg-label text-24 text-layer [--color-press:var(--color-press-on)]',
  open: 'relative size-control-s text-20 text-on-soft before:-inset-4',
  float: 'relative size-control-s bg-float text-20 text-label shadow-map before:-inset-4',
  ask: 'relative size-76 bg-float text-label shadow-map [--icon:min(2.125rem,42px)] aria-pressed:bg-label aria-pressed:text-page aria-pressed:[--color-press:var(--color-press-on)]',
  search: 'relative size-control-m bg-soft text-20 text-on-soft before:-inset-4',
  inside: 'absolute inset-e-2 top-1/2 -mt-22 size-44 text-22 text-on-soft',
  clear: 'absolute inset-e-8 top-1/2 -mt-16 size-32 text-17 text-label-2 before:-inset-8',
  back: 'absolute top-[calc(var(--spacing-safe-t)+12px)] left-[calc(14px+var(--spacing-safe-l)+var(--spacing-rail))] z-1 size-control-s bg-float text-20 text-label shadow-map before:-inset-4',
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_COUNT_LOOK =
  'absolute -inset-e-5 -top-5 h-(--size) min-w-(--size) rounded-pill bg-accent px-4 text-center text-[min(0.75rem,15px)] leading-(--size) font-600 text-on-accent tabular-nums [--size:max(18px,1.5em)]'
