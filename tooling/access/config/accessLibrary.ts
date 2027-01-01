import type { Spec } from 'axe-core'
import { ACCESS_RULES } from './accessRules'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ACCESS_LIBRARY: Spec = {
  rules: [
    ...Object.entries(ACCESS_RULES.narrowed).map(([id, { selector }]) => ({ id, selector })),
    {
      id: 'page-has-one-heading-one',
      selector: 'h1',
      any: ['first-heading-one'],
      metadata: {
        help: 'A page has one level-one heading',
        description: 'Ensure that a page says once what it is',
        helpUrl: 'https://www.w3.org/WAI/tutorials/page-structure/headings/',
      },
    },
  ],
  checks: [
    {
      id: 'first-heading-one',
      evaluate: (title: Element) => title === title.ownerDocument.querySelector('h1'),
      metadata: {
        impact: 'moderate',
        messages: {
          pass: 'This is the first h1 of the page',
          fail: 'The page already has its title above: make this an h2',
        },
      },
    },
  ],
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ACCESS_CANVAS = {
  getContext(): object {
    return {
      canvas: this,
      measureText: ({ length }: string) => ({ width: length * 30 }),
      getImageData: () => ({ data: new Uint32Array([1]) }),
      clearRect: () => undefined,
      fillText: () => undefined,
    }
  },
}
