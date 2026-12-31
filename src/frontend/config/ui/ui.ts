import { UI_ICON_BUTTON_LOOK, UI_ICON_BUTTON_LOOKS } from './uiButtons'
import { UI_ROW_LOOK, UI_ROW_LOOKS } from './uiRows'
import { UI_VALUE_LOOK, UI_VALUE_LOOKS } from './uiFieldLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_STEPPER_PACE = {
  amount: { firstMs: 400, nextMs: 90, hurriedMs: 40, hurriesAfter: 16 },
  small: { firstMs: 480, nextMs: 80, hurriedMs: 40, hurriesAfter: 15 },
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_PLOT_FONT = { smallRem: 0.875, rootPx: 16, mostPx: 20 } as const

export const UI_RULER = { gapPx: 11, reach: 300, near: 60 } as const

export const UI_NEXT_FIELD_MS = 60

export const UI_REEL = { turnMs: 65, frameMs: 50, settled: 0.004, mostBehind: 5 } as const

export const UI_MENU = { marginPx: 12, gapPx: 6 } as const

export const UI_ICON_LOOK = 'flex-none fill-current text-(length:--icon,1em)'

const GLYPH_LOOK = 'block size-[1em]'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_ICON_LOOKS = {
  plain: GLYPH_LOOK,
  quiet: `${GLYPH_LOOK} text-label-2`,
  faint: `${GLYPH_LOOK} text-label-3`,
  danger: `${GLYPH_LOOK} text-danger`,
  flag: 'block h-14 w-21 rounded-[3px]',
  mark: 'me-6 inline-block h-[0.9375em] w-auto align-[-0.125em] text-label-2',
  corner: 'absolute -right-5 -bottom-5 block size-26 rounded-circle bg-label p-4 text-page',
  chosen: `${GLYPH_LOOK} [--icon:1.25rem]`,
  picked: `${GLYPH_LOOK} opacity-0 transition-opacity duration-fast group-aria-checked:opacity-100`,
  notChosen: `${GLYPH_LOOK} invisible [--icon:1.25rem]`,
  between: 'mx-[0.1em] inline-block size-[1em] align-[-0.1em] text-label-3 [--icon:0.65em]',
  spare: `${GLYPH_LOOK} @max-[19rem]:hidden`,
  tile: `${GLYPH_LOOK} mx-auto mb-16 box-content rounded-card bg-soft p-18 [--icon:1.75rem]`,
  seeks: `${GLYPH_LOOK} animate-seek`,
  adds: `${GLYPH_LOOK} transition-[rotate] duration-med ease-spring group-aria-expanded:rotate-45`,
  goes: `${GLYPH_LOOK} absolute inset-e-18 top-1/2 -translate-y-1/2 text-label-2`,
  search: `${GLYPH_LOOK} pointer-events-none absolute inset-s-16 top-1/2 z-1 -translate-y-1/2 text-label-2 [--icon:1.25rem]`,
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_FIGURE_LOOKS = {
  plain: 'text-24/1.1 font-700 tracking-20',
  big: 'text-[clamp(2.5rem,12vw,3.25rem)] leading-1 font-700 tracking-25 proportional-nums',
  recipe: 'text-44 leading-1 font-650 tracking-25 proportional-nums',
  portion: 'text-36/1.1 font-700 tracking-20 [--unit:0.45em]',
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_HEAD_LOOK = 'flex items-center justify-between text-20/1.25 font-700 tracking-22 text-label'

export const UI_CARD_LOOKS = { plain: 'mb-group in-data-columns:mb-0', apart: 'mb-section', flush: '' } as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_SECTION_LOOKS = {
  plain: 'mb-section in-data-columns:mb-0',
  table: 'mb-section in-data-columns:mb-0',
  listed: 'mb-section in-data-columns:mb-4',
  near: 'mt-16 mb-section',
  apart: 'mt-40 mb-section',
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_PANEL_LOOKS = {
  plain: '-mx-bleed overflow-hidden',
  table: 'overflow-hidden rounded-card bg-soft [--spacing-bleed:16px]',
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_SPACE_LOOKS = { 3: 'mt-12', 4: 'mt-16', 5: 'mt-20', 6: 'mt-24' } as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_MENU_LOOKS = {
  bare: `${UI_ICON_BUTTON_LOOK} ${UI_ICON_BUTTON_LOOKS.bare}`,
  round: `${UI_ICON_BUTTON_LOOK} ${UI_ICON_BUTTON_LOOKS.round}`,
  plus: `${UI_ICON_BUTTON_LOOK} ${UI_ICON_BUTTON_LOOKS.plus}`,
  value: `${UI_VALUE_LOOK} ${UI_VALUE_LOOKS.plain}`,
  title:
    'relative inline-flex min-h-44 max-w-full min-w-0 flex-none items-center gap-6 rounded-card py-4 pe-8 text-[min(1.5rem,7.2vw)] font-700 tracking-20 text-label [--icon:0.875rem] after:absolute after:inset-x-0 after:-inset-y-4 pressed:scale-97',
  row: `text-label ${UI_ROW_LOOK} ${UI_ROW_LOOKS.plain.plain}`,
  own: '',
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_MENU_AT_ONCE: readonly string[] = [
  'bare',
  'round',
  'plus',
  'title',
] satisfies (keyof typeof UI_MENU_LOOKS)[]
