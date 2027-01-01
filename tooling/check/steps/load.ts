import { FIRST_LOAD } from '../../build/config/firstLoad'
import { keepLoad, kilobytes, lastLoad, whatGrew } from '../../build/steps/loadReport'
import { ownLoad } from '../../build/steps/ownLoad'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function load(): Promise<string> {
  const own = await ownLoad()
  if (own.bytes <= FIRST_LOAD.mostOwn) {
    keepLoad(own)
    return ''
  }
  return [
    `Every start of the app loads ${kilobytes(own.bytes)} of our own code, at most ${kilobytes(FIRST_LOAD.mostOwn)}.`,
    whatGrew(own, lastLoad()),
    'Take it with import() where it is needed, as src/frontend/services/recorder/Recorder.ts does,',
    'or raise mostOwn in tooling/build/config/firstLoad.ts and say in the commit what it is worth.',
  ].join('\n')
}
