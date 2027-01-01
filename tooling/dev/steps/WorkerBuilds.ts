import { watch } from 'node:fs'
import { z } from 'zod'
import { PATHS } from '../../system/config/paths'
import { inRoot, readText } from '../../system/tools/files'
import { buildApart } from './buildApart'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class WorkerBuilds {
  private due = new Set<string>()
  private settling: NodeJS.Timeout | undefined
  private building = Promise.resolve()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  follow(): void {
    watch(inRoot('src'), { recursive: true }, (_event, file) => {
      const source = `src/${file}`
      if (this.isOfWorker(source)) this.ask('worker', `${source} changed`)
    })
    watch(inRoot(PATHS.wikiPages), { recursive: true }, (_event, file) => {
      this.ask('files', `${PATHS.wikiPages}/${file} changed`)
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private isOfWorker(source: string): boolean {
    if (source.endsWith('.gen.ts')) return false
    const known = z.array(z.string()).parse(JSON.parse(readText(PATHS.workerSources)))
    const isNew = source.startsWith(`${PATHS.routes}/`) || source.startsWith(`${PATHS.migrations}/`)
    return isNew || known.includes(source)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private ask(step: string, why: string): void {
    clearTimeout(this.settling)
    if (!this.due.has(step)) console.log(`${why}: building the ${step} again`)
    this.due.add(step)
    this.settling = setTimeout(() => {
      const steps = [...this.due]
      this.due.clear()
      this.building = this.building.then(() => buildApart(steps))
    }, 300)
  }
}
