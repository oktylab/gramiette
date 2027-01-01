import type { Fixed } from '@/shared/core/fixed'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_RIM_LOOK = 'contrast-more:[outline:1.5px_solid_var(--color-edge)]'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const SEGMENT_LOOK =
  'relative z-1 flex items-center justify-center gap-6 text-center leading-1.15 font-600 whitespace-nowrap text-label-2 transition-[color] aria-checked:text-label'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const CHIP_LOOK =
  'relative inline-flex min-h-control-s flex-none items-center gap-6 rounded-card bg-soft px-16 py-7 text-15 font-600 text-on-soft move-chip after:absolute after:inset-x-0 after:-inset-y-4 aria-pressed:rounded-control aria-pressed:bg-label aria-pressed:text-page aria-pressed:[--color-press:var(--color-press-on)] pressed:scale-97'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type UiChoiceLook =
  'segments' | 'words' | 'chips' | 'chipsWrap' | 'cards' | 'rounds' | 'tiles' | 'pictures' | 'tabs'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiChoiceLooks {
  box: string
  pill?: string
  option: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_CHOICE_LOOKS: Fixed<Record<UiChoiceLook, UiChoiceLooks>> = {
  segments: {
    box: `relative isolate no-scrollbar flex min-h-control-m min-w-0 overflow-x-auto overscroll-x-contain rounded-field bg-soft p-4 @max-[16rem]:data-many:grid @max-[16rem]:data-many:grid-cols-[1fr_1fr] ${UI_RIM_LOOK}`,
    pill: 'before:absolute before:top-0 before:left-0 before:z-0 before:h-(--h,0) before:w-(--w,0) before:transform-[translate(var(--x,0),var(--y,0))_scale(var(--grip,1))] before:rounded-control before:bg-thumb before:shadow-thumb has-[[aria-checked=true][data-pressed=aim]]:before:[--grip:0.95] data-placed:before:move-pill',
    option: `min-h-40 shrink-0 grow px-[clamp(9px,10vw-23px,16px)] py-6 text-(length:--choice,var(--text-15)) ${SEGMENT_LOOK}`,
  },
  words: {
    box: 'relative isolate flex min-w-0 flex-wrap gap-x-[clamp(14px,5vw,32px)]',
    pill: 'before:absolute before:top-0 before:left-0 before:z-0 before:h-3 before:w-(--w,0) before:transform-[translate(var(--x,0),calc(var(--y,0px)+var(--h,0px)-8px))] before:rounded-[2px] before:bg-label data-placed:before:move-pill',
    option: `min-h-44 min-w-44 text-16 after:absolute after:-inset-x-8 after:inset-y-0 ${SEGMENT_LOOK}`,
  },
  chips: {
    box: '-mx-bleed no-scrollbar flex min-h-control-s scroll-px-bleed gap-8 overflow-x-auto px-bleed',
    option: `max-w-[70%] whitespace-nowrap first:ms-auto last:me-auto ${CHIP_LOOK}`,
  },
  chipsWrap: { box: 'flex flex-wrap gap-8', option: `max-w-full ${CHIP_LOOK}` },
  cards: {
    box: 'grid gap-10',
    option:
      'group flex min-h-72 w-full items-center gap-12 rounded-card bg-soft px-20 py-14 text-start text-18 font-600 tracking-12 text-on-soft [--icon:1.375rem] move-choice aria-checked:bg-label aria-checked:text-page short:min-h-56 short:py-10',
  },
  rounds: {
    box: 'grid grid-cols-4 gap-12',
    option:
      'aspect-square rounded-circle bg-soft text-26 font-700 text-on-soft tabular-nums transition-[background] duration-fast aria-checked:bg-accent aria-checked:text-on-accent',
  },
  tiles: {
    box: 'grid grid-cols-[repeat(auto-fit,minmax(max(8.25rem,34%),1fr))] gap-8',
    option:
      'flex min-h-56 min-w-0 items-center gap-12 rounded-control bg-soft px-16 py-8 text-start leading-1.2 font-550 text-on-soft [--icon:1.375rem] last:odd:col-span-full aria-pressed:bg-label aria-pressed:text-page max-[351px]:gap-8 max-[351px]:px-12 max-[351px]:text-14',
  },
  pictures: {
    box: 'grid grid-cols-[repeat(auto-fill,minmax(max(4.5rem,22%),1fr))] gap-4',
    option:
      'grid min-w-0 content-start justify-items-center gap-6 rounded-field px-4 pt-10 pb-8 text-center text-14/1.25 aria-checked:bg-soft aria-checked:font-600 aria-checked:shadow-focus short:gap-2 short:py-4',
  },
  tabs: {
    box: 'flex flex-wrap gap-x-18',
    option:
      'inline-flex min-h-44 items-center gap-6 border-b-[2.5px] border-b-transparent text-16 font-600 text-label-2 transition-[color] aria-checked:border-b-label aria-checked:text-label',
  },
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_CHOICE_PRESSES: Fixed<{ [look in UiChoiceLook]?: 'now' | 'aim' }> = {
  segments: 'aim',
  words: 'aim',
  chips: 'now',
  chipsWrap: 'now',
}
