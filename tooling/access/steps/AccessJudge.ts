import axe, { type NodeResult } from 'axe-core'
import { Window } from 'happy-dom'
import { z } from 'zod'
import { ACCESS_LIBRARY } from '../config/accessLibrary'
import { ACCESS_RULES } from '../config/accessRules'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface AccessFault {
  rule: string
  help: string
  wayOut: string
  element: Element
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class AccessJudge {
  readonly rules: string[]
  private readonly document = new Window().document

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor() {
    axe.configure(ACCESS_LIBRARY)
    this.rules = axe.getRules().flatMap(({ ruleId }) => (ruleId in ACCESS_RULES.leftOut ? [] : [ruleId]))
    const { document } = this
    document.write(
      '<!doctype html><html lang="en"><head><style>[hidden]{display:none}</style></head><body></body></html>',
    )
    Object.assign(document, { elementsFromPoint: () => [] })
    Object.assign(document.defaultView?.HTMLCanvasElement.prototype ?? {}, {
      getContext(): object {
        return {
          canvas: this,
          measureText: ({ length }: string) => ({ width: length * 30 }),
          getImageData: () => ({ data: new Uint32Array([1]) }),
          clearRect: () => undefined,
          fillText: () => undefined,
        }
      },
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  async faultsIn(html: string, isWhole: boolean): Promise<AccessFault[]> {
    this.document.body.innerHTML = html.includes('<main') ? html : `<main>${html}</main>`
    const { violations, incomplete } = await axe.run(z.custom<Element>().parse(this.document.documentElement), {
      runOnly: isWhole ? this.rules : this.rules.filter((rule) => !ACCESS_RULES.ofWholePage.includes(rule)),
      resultTypes: ['violations', 'incomplete'],
      elementRef: true,
      iframes: false,
      preload: false,
    })
    for (const { id, error } of incomplete)
      if (error) throw new Error(`axe-core cannot judge ${id} on a drawn page: ${error.message}`)
    return [...violations, ...incomplete].flatMap(({ id, help, nodes }) =>
      nodes.flatMap((node) =>
        node.element ? [{ rule: id, help, wayOut: this.wayOut(node), element: node.element }] : [],
      ),
    )
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private wayOut({ any, all, none }: NodeResult): string {
    const missing = any.slice(0, 2).map(({ message }) => message)
    const wrong = [...all, ...none].map(({ message }) => message)
    return [...wrong, missing.join(', or: ')].filter(Boolean).join('; ').replaceAll(/\s+/g, ' ')
  }
}
