import { UI_RIM_LOOK } from './uiChoiceLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_NUMBER_GROUP_LOOKS = {
  amount: 'grid grid-cols-1 gap-8',
  pair: 'flex justify-center gap-8 [--value:5.25rem]',
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_STEP_BUTTON_LOOK = 'grid flex-none touch-manipulation place-items-center text-on-soft pressed:scale-94'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_STEPPER_LOOKS = {
  amount: {
    box: 'flex items-center justify-between gap-8',
    button: 'size-control-l rounded-circle bg-soft text-22 select-none',
  },
  small: {
    box: `flex min-w-0 items-center justify-between gap-4 rounded-field bg-soft p-4 ${UI_RIM_LOOK}`,
    button: 'size-control-s rounded-control bg-thumb text-17 shadow-thumb',
  },
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_RULER_PART_LOOKS = {
  box: '@container relative min-w-0 justify-self-stretch mask-[linear-gradient(90deg,transparent,black_22%,black_78%,transparent)] summing:hidden',
  mark: 'after:pointer-events-none after:absolute after:left-1/2 after:rounded-[9px]',
  strip: 'no-scrollbar cursor-ew-resize overflow-x-auto overflow-y-hidden overscroll-x-contain',
  scale:
    'before:absolute before:inset-x-[calc(50cqw-1px)] before:top-7 before:h-(--short) before:bg-[repeating-linear-gradient(90deg,var(--color-label-4)_0_2px,transparent_2px_11px)]',
  long: 'absolute top-7 left-[calc(50cqw+var(--x))] grid w-max -translate-x-1/2 justify-items-center whitespace-nowrap text-label-2 tabular-nums before:mb-6 before:h-(--long) before:w-2 before:bg-label-3',
  band: 'absolute top-7 left-[calc(50cqw-1px+var(--x))] h-(--short) rounded-pill',
  changed:
    'absolute top-7 left-[calc(50cqw-1px+var(--x))] h-(--short) bg-[repeating-linear-gradient(90deg,var(--color-accent-line)_0_2px,transparent_2px_11px)]',
  usual:
    'absolute top-7 left-[calc(50cqw-1px+var(--x))] h-(--short) before:absolute before:-top-7 before:-left-1 before:size-4 before:rounded-circle before:bg-label-2',
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_RULER_LOOKS = {
  plain: {
    box: '-mx-bleed mt-(--ruler-gap,8px) [--long:var(--ruler-long,27px)] [--short:var(--ruler-short,15px)]',
    mark: 'after:top-0 after:-ml-2 after:h-[calc(var(--long)+14px)] after:w-4 after:bg-accent',
    strip: 'touch-pan-x overscroll-y-contain',
    lines: 'relative h-[calc(var(--long)+8px+2.4em)] text-(length:--ruler-text,var(--text-14))',
    usual: '',
  },
  fine: {
    box: 'scale-[0.8_1] transition-[scale] duration-med ease-soft [--long:22px] [--short:14px] @max-[20.5rem]:scale-[0.92_1]',
    mark: 'after:top-1 after:-ml-1.5 after:h-[calc(var(--long)+10px)] after:w-3 after:bg-label',
    strip: 'touch-pan-x touch-pan-y',
    lines: 'relative h-[calc(var(--long)+12px)]',
    usual: '',
  },
  held: {
    box: 'scale-[1_1.5] transition-[scale] duration-med ease-soft [--long:22px] [--short:14px]',
    mark: 'after:top-1 after:-ml-1.5 after:h-[calc(var(--long)+10px)] after:w-3 after:bg-label',
    strip: 'touch-pan-x touch-pan-y',
    lines: 'relative h-[calc(var(--long)+12px)]',
    usual: 'before:scale-[1_0.667]',
  },
} as const
