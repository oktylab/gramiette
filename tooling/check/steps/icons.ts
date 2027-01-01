import { foodFilesWithIcons } from '../../foods/readers/foodIconFiles'
import { oldAmong } from '../../generate/steps/generated'
import { generatedIcons } from '../../generate/steps/icons'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function icons(): Promise<string> {
  const old = oldAmong([...(await generatedIcons()), ...foodFilesWithIcons()])
  return old.map(({ file }) => `${file} is not as its source says: npm run generate`).join('\n')
}
