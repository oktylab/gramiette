import type { ReactElement } from 'react'
import { Row } from '@/components/ui'
import type { WikiPage } from '@/components/wiki/wikiFile'

export const PageRow = ({ page: { slug, title } }: { page: WikiPage }): ReactElement => (
  <Row title={title} chevron href={`/wiki/${slug}`} />
)
