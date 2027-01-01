import { UI_RIM_LOOK } from './uiChoiceLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const UI_FOOTED_LOOK = 'footed:scroll-mt-80 footed:scroll-mb-136'

export const UI_FIELD_LOOK = `group/field grid min-h-56 w-full min-w-0 cursor-text grid-cols-1 gap-1 bg-soft px-16 text-label transition-shadow focus-within:shadow-focus ${UI_RIM_LOOK}`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_FIELD_LOOKS = {
  plain: 'rounded-field py-6',
  table: 'relative rounded-card py-10 before:hairline',
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_FIELD_NAME_LOOK =
  'max-w-full origin-left justify-self-start truncate pe-cut text-14/1.35 text-label-2 transition-transform ease-soft group-focus-within/field:text-label'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_FIELD_FLOAT_LOOK =
  'not-group-focus-within/field:group-has-placeholder-shown/field:translate-y-12 not-group-focus-within/field:group-has-placeholder-shown/field:scale-114'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_FIELD_INPUT_LOOKS = {
  line: `w-full min-w-0 text-17/1.4 font-600 tracking-12 outline-none placeholder:font-450 placeholder:text-label-3 ${UI_FOOTED_LOOK}`,
  note: `field-sizing-content min-h-[1.4em] w-full min-w-0 resize-none text-17/1.4 font-450 tracking-12 outline-none placeholder:text-label-3 ${UI_FOOTED_LOOK}`,
  cell: `min-h-42 min-w-0 flex-[1_1_5rem] rounded-control py-6 text-end text-16 font-600 tracking-12 text-on-soft outline-none placeholder:font-450 placeholder:text-label-3 ${UI_RIM_LOOK} ${UI_FOOTED_LOOK}`,
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_VALUE_LOOK = `relative inline-flex max-w-full min-w-0 flex-none items-center justify-center gap-6 tracking-12 outline-none [--icon:0.875rem] after:absolute pressed:scale-97 ${UI_RIM_LOOK}`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_VALUE_LOOKS = {
  plain:
    'min-h-control-s rounded-control bg-soft px-14 py-6 text-16 font-600 text-on-soft after:inset-x-0 after:-inset-y-4',
  quiet: 'min-h-44 rounded-control px-8 text-16 font-450 text-label-2 after:inset-x-0 after:-inset-y-4',
  inline:
    'underline decoration-label-3 decoration-[1.5px] underline-offset-3 after:-inset-x-8 after:-top-20 after:-bottom-4',
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const PLACED_LOOKS = {
  row: {
    box: `relative grid min-h-control-s w-(--value,6.75rem) max-w-full min-w-0 flex-none cursor-text grid-flow-col grid-cols-1 content-center items-baseline gap-4 rounded-control bg-soft px-14 py-6 text-16 font-600 text-on-soft after:absolute after:inset-x-0 after:-inset-y-4 focus-within:shadow-focus ${UI_RIM_LOOK}`,
    figure: 'min-w-0 tracking-0',
    input: 'text-end placeholder:font-450 focus:placeholder:text-transparent',
    unit: 'text-14',
  },
  step: {
    box: 'grid min-w-0 flex-1 cursor-text grid-flow-col grid-cols-[auto] content-center items-baseline justify-center gap-4',
    figure: 'min-h-40 max-w-[6.2ch] min-w-[1.5ch] items-center text-18 font-650 tracking-20',
    input: 'text-center focus:placeholder:text-transparent',
    unit: 'text-14',
  },
  large: {
    box: 'grid min-h-64 min-w-0 flex-1 cursor-text grid-flow-col grid-cols-[auto] content-center items-baseline justify-center gap-6',
    figure: 'max-w-[6.2ch] min-w-[1.5ch] text-[clamp(2.5rem,14vw,3.5rem)] leading-1.1 font-760 tracking-20',
    input: 'text-center focus:placeholder:text-transparent',
    unit: 'text-18',
  },
  asked: {
    box: 'grid min-h-64 min-w-0 flex-1 cursor-text grid-flow-col grid-cols-[auto] content-center items-baseline justify-center gap-6',
    figure: 'max-w-[5.2ch] min-w-[1.5ch] text-[clamp(3.25rem,19vw,5rem)] leading-1.1 font-760 tracking-20',
    input: 'text-center focus:placeholder:text-transparent',
    unit: 'text-20',
  },
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_NUMBER_LOOKS = {
  plain: PLACED_LOOKS,
  table: {
    ...PLACED_LOOKS,
    step: { ...PLACED_LOOKS.step, input: 'text-center' },
    row: {
      box: `grid min-h-42 min-w-0 flex-[1_1_5rem] cursor-text grid-flow-col grid-cols-1 content-center items-baseline gap-4 rounded-control py-6 text-16 font-600 text-on-soft after:absolute after:inset-0 ${UI_RIM_LOOK}`,
      figure: 'min-w-0 tracking-0',
      input: 'text-end placeholder:font-450',
      unit: 'text-14',
    },
  },
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_NUMBER_PART_LOOKS = {
  figure:
    'grid tabular-nums before:invisible before:col-start-1 before:row-start-1 before:overflow-hidden before:px-[0.1em] before:whitespace-pre before:content-[attr(data-text)]',
  input: `peer col-start-1 row-start-1 w-0 min-w-full outline-none placeholder:text-label-3 data-sum:scroll-mt-80 data-sum:scroll-mb-136 in-data-sheet:data-sum:scroll-mb-84 ${UI_FOOTED_LOOK}`,
  counted: 'not-focus:text-transparent',
  unit: 'font-450 text-label-2',
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_COUNTER_LOOK =
  'my-[-0.12em] inline-flex mask-[linear-gradient(transparent,black_0.2em,black_calc(100%-0.2em),transparent)] py-[0.12em] whitespace-pre tabular-nums'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_COUNTER_LOOKS = {
  plain: '',
  field: 'pointer-events-none z-1 col-start-1 row-start-1 justify-self-center peer-focus:invisible',
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_SEARCH_LOOKS = {
  page: { box: 'mb-20', field: 'flex-1' },
  sheet: { box: 'mb-10', field: 'flex-1' },
  top: {
    box: 'sticky top-77 z-4 -mx-bleed mb-6 bg-sheet px-bleed pb-8',
    field: 'flex-[1_1_calc(70px+1.25rem+4rem)]',
  },
  topWraps: {
    box: 'sticky top-77 z-4 -mx-bleed mb-6 flex-wrap bg-sheet px-bleed pb-8',
    field: 'flex-[1_1_calc(70px+1.25rem+4rem)]',
  },
} as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const UI_SEARCH_INPUT_LOOK =
  'h-control-m w-full rounded-field bg-soft ps-[calc(26px+var(--text-20))] pe-44 text-16 font-550 outline-none placeholder:font-450 placeholder:text-label-3 focus:shadow-focus cancel:hidden'
