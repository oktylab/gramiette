import { describe, expect, it } from 'vitest'
import { outline } from '@/page/wait/outline'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('outline', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What gives a thing its size stays, and what says something goes.
  it.for([
    ['a line of text is one bar', '<p class="big">Eat <b>12 g</b></p>', '<wait-block>nnn <b>00 n</b></wait-block>'],
    [
      'texts side by side are bars of their own',
      '<p><span class="a">On</span><i class="b">é1</i></p>',
      '<span class="a"><wait-block>nn</wait-block></span><i class="b"><wait-block>n0</wait-block></i>',
    ],
    [
      'an icon keeps its room',
      '<p><svg class="icn" aria-label="Star"><path d="M1"></path></svg></p>',
      '<svg class="icn"></svg>',
    ],
    [
      'a chart is a block',
      '<p><svg viewBox="0 0 9 9" width="9"><path></path></svg></p>',
      '<svg viewbox="0 0 9 9" width="9" class="wait-pic"></svg>',
    ],
    [
      'a photo loads nothing',
      '<p>1<img src="/a.jpg" alt="Me" width="9"></p>',
      '<wait-block>0</wait-block><img width="9" class="wait-pic">',
    ],
    [
      'a picture and its ground are one block',
      '<p><span class="tile"><img src="/a.svg" class="icn"></span></p>',
      '<span class="tile wait-bar"><img class="icn wait-off"></span>',
    ],
    [
      'a dot is left out',
      '<p><i class="dot" style="color:red"></i></p>',
      '<i class="dot wait-off" style="color:red"></i>',
    ],
    [
      'a bar filled by its parts is one block',
      '<p><span class="split"><i class="a"></i><i class="b"></i></span></p>',
      '<span class="split wait-bar"></span>',
    ],
    [
      'a sign beside a number keeps its room and is not seen',
      '<p><i class="a">~</i><b class="c">12</b></p>',
      '<i class="a"><wait-block class="wait-off">.</wait-block></i><b class="c"><wait-block>00</wait-block></b>',
    ],
    [
      'so are a drawing and its ground',
      '<p><span class="tile"><svg viewBox="0 0 9 9"><path></path></svg></span></p>',
      '<span class="tile wait-bar"><svg viewbox="0 0 9 9" class="wait-off"></svg></span>',
    ],
    ['what only a reader hears is left out', '<p><span class="sr-only">Hi</span></p>', ''],
    [
      'where a place begins is no element',
      '<p><wait-place name="a"><b class="c">1</b></wait-place></p>',
      '<b class="c"><wait-block>0</wait-block></b>',
    ],
  ])('%s', ([, real = '', waiting]) => {
    expect(outline(real).map(({ html }) => html)).toEqual([waiting])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('puts the logo where a chart will be, also before that is drawn', () => {
    const [chart] = outline('<div class="plot" style="height:160px"></div>')
    expect(chart).toEqual({
      tag: 'div',
      className: 'plot wait-pic',
      style: 'height:160px',
      html: '<span class="waitmark"></span>',
    })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('draws a ring as thick as it is, whole and without what it says', () => {
    const ring = '<circle cx="50" cy="50" r="44" stroke-width="9" stroke="red" stroke-dasharray="3 9"></circle>'
    const [plate] = outline(`<div class="plate"><svg viewBox="0 0 100 100">${ring}${ring}</svg><b>1200</b></div>`)
    expect(plate?.className).toBe('plate wait-round')
    expect(plate?.html).toBe(
      '<svg viewbox="0 0 100 100"><circle cx="50" cy="50" r="44" stroke-width="9"></circle></svg><span class="waitmark"></span>',
    )
  })
})
