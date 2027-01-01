import { type ReactElement, useState } from 'react'
import { UiSection } from '@/frontend/components/ui'
import { WikiSourceRow } from '@/frontend/components/wiki/WikiSourceRow'
import { WikiSourceSheet } from '@/frontend/components/wiki/WikiSourceSheet'
import type { WikiRef } from '@/frontend/schemas/wiki'
import { useApp } from '@/frontend/hooks/app/useApp'
import { WikiArticleBlock } from './WikiArticleBlock'
import { citedKeys, parseBlocks } from '@/frontend/features/wiki/utils/wikiParseBlocks'
import { wikiSpace } from '@/frontend/features/wiki/utils/wikiSpace'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface WikiArticleProps {
  body: string
  refs: Record<string, WikiRef>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function WikiArticle({ body, refs }: WikiArticleProps): ReactElement {
  const { t } = useApp()
  const [open, setOpen] = useState<WikiRef | null>(null)
  const blocks = parseBlocks(body)
  const keys = citedKeys(blocks).filter((key) => refs[key])
  const citations = { refs, keys, onOpen: setOpen }
  const sources = keys.flatMap((key) => refs[key] ?? [])
  return (
    <>
      <article className="text-17/[1.62] tracking-[-0.004em] text-article">
        {blocks.map((block, i) => (
          <WikiArticleBlock key={i} block={block} space={wikiSpace(block, blocks[i - 1])} citations={citations} />
        ))}
      </article>
      {sources.length > 0 && (
        <UiSection title={t('wiki.sources')} look="apart">
          {sources.map((source, i) => (
            <WikiSourceRow key={keys[i]} source={source} number={i + 1} onOpen={setOpen} />
          ))}
        </UiSection>
      )}
      <WikiSourceSheet source={open} onClose={() => setOpen(null)} />
    </>
  )
}
