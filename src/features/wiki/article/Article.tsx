import { type ReactElement, useState } from 'react'
import { Section } from '@/components/ui'
import { SourceRow } from '@/components/wiki/SourceRow'
import { SourceSheet } from '@/components/wiki/SourceSheet'
import type { WikiRef } from '@/components/wiki/wikiFile'
import { useApp } from '@/page/app/useApp'
import { ArticleBlock } from './ArticleBlock'
import { citedKeys, parseBlocks } from './parseBlocks'

interface ArticleProps {
  body: string
  refs: Record<string, WikiRef>
}

export function Article({ body, refs }: ArticleProps): ReactElement {
  const { t } = useApp()
  const [open, setOpen] = useState<WikiRef | null>(null)
  const blocks = parseBlocks(body)
  const keys = citedKeys(blocks).filter((key) => refs[key])
  const citations = { refs, keys, onOpen: setOpen }
  const sources = keys.flatMap((key) => refs[key] ?? [])
  return (
    <>
      <article className="prose">
        {blocks.map((block, i) => (
          <ArticleBlock key={i} block={block} citations={citations} />
        ))}
      </article>
      {sources.length > 0 && (
        <Section title={t('wiki.sources')} className="mt-10">
          {sources.map((source, i) => (
            <SourceRow key={keys[i]} source={source} number={i + 1} onOpen={setOpen} />
          ))}
        </Section>
      )}
      <SourceSheet source={open} onClose={() => setOpen(null)} />
    </>
  )
}
