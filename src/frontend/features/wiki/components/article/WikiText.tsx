import type { ReactNode } from 'react'
import { UiPageLink } from '@/frontend/components/ui'
import { WikiCiteMarks } from './WikiCiteMarks'
import type { WikiCitations, WikiInline } from '@/frontend/features/wiki/utils/wikiParseBlocks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface WikiTextProps {
  parts: WikiInline[]
  citations: WikiCitations
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function WikiText({ parts, citations }: WikiTextProps): ReactNode[] {
  return parts.map((part, i) => {
    if ('text' in part) {
      if (part.kind === 'text') return part.text
      return (
        <code key={i} className="rounded-[6px] bg-card-2 px-[0.38em] py-[0.1em] text-[0.92em] wrap-anywhere">
          {part.text}
        </code>
      )
    }
    if (part.kind === 'cite') return <WikiCiteMarks key={i} keys={part.keys} citations={citations} />
    const words = <WikiText parts={part.parts} citations={citations} />
    if (part.kind === 'link') {
      return (
        <UiPageLink
          key={i}
          href={part.href.replace('wiki:', '/wiki/')}
          className="text-label underline decoration-label-3 underline-offset-3"
        >
          {words}
        </UiPageLink>
      )
    }
    if (part.kind === 'em') return <em key={i}>{words}</em>
    return (
      <strong key={i} className="font-640 text-label">
        {words}
      </strong>
    )
  })
}
