import type { Fixed } from '@/shared/core/fixed'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const NO_LAYOUT = 'needs the sizes and places a browser gives, and a page drawn without one has none'

const NO_FRAME = 'judges the frame around a page, which the drawing does not have'

const NO_FRAMES = 'judges pages inside a page, and the app has none'

const OF_WHOLE_PAGE: Fixed<string[]> = ['page-has-heading-one', 'page-has-one-heading-one']

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ACCESS_RULES = {
  leftOut: {
    'color-contrast': `${NO_LAYOUT}: tests/frontend/styles/designTokens.test.ts holds the colours`,
    'color-contrast-enhanced': NO_LAYOUT,
    'css-orientation-lock': NO_LAYOUT,
    'hidden-content': NO_LAYOUT,
    'link-in-text-block': NO_LAYOUT,
    'p-as-heading': NO_LAYOUT,
    'scrollable-region-focusable': NO_LAYOUT,
    'table-fake-caption': NO_LAYOUT,
    'target-size': NO_LAYOUT,
    'no-autoplay-audio': 'has to load the sound to know how long it is',
    'aria-hidden-body': NO_FRAME,
    bypass: NO_FRAME,
    'document-title': `${NO_FRAME}: the app takes the title from the h1, which is asked for here`,
    'html-has-lang': `${NO_FRAME}: ESLint reads it in src/app/layout.tsx`,
    'html-lang-valid': NO_FRAME,
    'html-xml-lang-mismatch': NO_FRAME,
    'landmark-main-is-top-level': NO_FRAME,
    'landmark-no-duplicate-main': NO_FRAME,
    'landmark-one-main': NO_FRAME,
    'meta-refresh': NO_FRAME,
    'meta-refresh-no-exceptions': NO_FRAME,
    'meta-viewport': NO_FRAME,
    'meta-viewport-large': NO_FRAME,
    region: NO_FRAME,
    'skip-link': NO_FRAME,
    'frame-focusable-content': NO_FRAMES,
    'frame-tested': NO_FRAMES,
    'frame-title': NO_FRAMES,
    'frame-title-unique': NO_FRAMES,
    'identical-links-same-purpose': 'only asks somebody to read the links, and is no part of level AA',
  },
  narrowed: {
    'label-content-name-mismatch': {
      selector: '*:not([data-i]), [data-today]',
      why: 'a day of the strip shows T 2 and is called Tuesday 2 June: the letter is short for the word, and is not said',
    },
    'video-caption': { selector: 'video:not([muted])', why: 'the camera has no sound to write down' },
  },
  ofWholePage: OF_WHOLE_PAGE,
} as const
