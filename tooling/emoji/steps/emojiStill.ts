import { EMOJI_STYLES, EMOJI_TEXT } from '../config/emojiText'
import { type EmojiStyles, emojiStyles, movementsOf, type Styles } from '../readers/emojiStyles'
import { type SvgNode, svgText, svgTree } from '../readers/svgTree'
import { poseAt } from './poseAt'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function emojiStill(svg: string, rest: number): string {
  const [, css] = EMOJI_TEXT.style.exec(svg) ?? []
  if (css === undefined) return svg
  const styles = emojiStyles(css)
  const still = stillNode(svgTree(svg.replace(EMOJI_TEXT.style, '')), styles, rest)
  return svgText(still ? withoutUnused(still) : { tag: 'svg', attributes: {}, children: [] })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function stillNode({ tag, attributes, children }: SvgNode, styles: EmojiStyles, rest: number): SvgNode | null {
  const { class: name = '', ...own } = attributes
  const usual: Styles = Object.fromEntries(
    name.split(' ').flatMap((one) => Object.entries(styles.classes.get(one) ?? {})),
  )
  const moved = movementsOf(usual.animation ?? '', styles).map((movement) => poseAt(rest, movement))
  const pose: Styles = Object.fromEntries([usual, ...moved].flatMap(Object.entries<string>))
  if (Number(pose.opacity ?? own.opacity ?? 1) === 0) return null
  const painted = Object.entries(pose).filter(([property]) => !isPlaced(property) && !property.startsWith('--'))
  const transform = [placeOf(pose), own.transform].filter(Boolean).join(' ')
  return {
    tag,
    attributes: {
      ...own,
      ...Object.fromEntries(painted.map(([property, value]) => [property, outlineOf(value)])),
      ...(transform && { transform }),
    },
    children: children.flatMap((child) => stillNode(child, styles, rest) ?? []),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function placeOf({ translate, rotate, scale, 'transform-origin': origin }: Styles): string {
  const [originX = 0, originY = 0] = numbersIn(origin)
  const [x = 0, y = 0] = numbersIn(translate)
  const [angle = 0] = numbersIn(rotate)
  const [wide = 1, high = wide] = numbersIn(scale)
  const isMoved = [x, y, angle, wide - 1, high - 1].some(Boolean)
  if (!isMoved) return ''
  const parts = [
    { name: 'translate', values: [x + originX, y + originY], nothing: 0 },
    { name: 'rotate', values: [angle], nothing: 0 },
    { name: 'scale', values: [wide, high], nothing: 1 },
    { name: 'translate', values: [-originX, -originY], nothing: 0 },
  ]
  return parts
    .filter(({ values, nothing }) => values.some((value) => value !== nothing))
    .map(({ name, values }) => `${name}(${values.map(short).join(' ')})`)
    .join('')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withoutUnused(svg: SvgNode): SvgNode {
  const text = svgText(svg)
  const isUsed = ({ attributes: { id } }: SvgNode): boolean =>
    !id || text.includes(`url(#${id})`) || text.includes(`"#${id}"`)
  const kept = (node: SvgNode): SvgNode => ({ ...node, children: node.children.filter(isUsed).map(kept) })
  const less = kept(svg)
  return svgText(less) === text ? less : withoutUnused(less)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isPlaced = (property: string): boolean => EMOJI_STYLES.placed.some((one) => one === property)

const outlineOf = (value: string): string => value.replace(/^path\("(.*)"\)$/, '$1').trim()

const numbersIn = (text = ''): number[] => [...text.matchAll(EMOJI_TEXT.number)].map(Number)

const short = (value: number): number => Math.round(value * 1000) / 1000
