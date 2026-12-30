import { MARK } from '@/config/mark'

const SHAPES = MARK.map(({ path, strength }) => `<path fill-opacity="${strength}" d="${path}"/>`).join('')

// The mark, standing still, in the colour of the text around it.
export const MARK_PICTURE = `<svg viewBox="12 10 232 232" fill="currentColor" aria-hidden="true">${SHAPES}</svg>`

// As wide as --mark says. What moves is drawn on a canvas a good deal wider, so that a line has room to fly off.
export const MARK_CSS =
  '.mark{position:relative;width:var(--mark);height:var(--mark)}' +
  '.mark svg{display:block;width:100%;height:100%}' +
  '.mark canvas{position:absolute;max-width:none;left:50%;top:50%;width:calc(var(--mark)*512/232);height:calc(var(--mark)*512/232);' +
  'transform:translate(-50%,-50%);pointer-events:none}'

// Makes the mark in this element move, and answers what ends it. The first screen needs it before any bundle is there, so it
// is a script of the page. A worker (/engine/mark.js) draws; until it has, and where it cannot, the mark stands still.
export const MARK_SCRIPT =
  'window.__moveMark=function(h,m){try{' +
  "if(document.documentElement.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion:reduce)').matches)return;" +
  "var d=document,s=h.querySelector('svg'),c=d.createElement('canvas'),w=new Worker('/engine/mark.js');" +
  "c.setAttribute('aria-hidden','true');h.appendChild(c);" +
  'c.width=c.height=Math.round(c.offsetWidth*Math.max(2,devicePixelRatio));' +
  // a colour can be written in many ways: one point painted with it says how much red, green and blue it is
  "var p=d.createElement('canvas').getContext('2d');p.fillStyle=getComputedStyle(h).color;p.fillRect(0,0,1,1);" +
  'var i=Array.from(p.getImageData(0,0,1,1).data).slice(0,3).map(function(v){return v/255}),' +
  "o=c.transferControlToOffscreen();w.onmessage=function(){s.style.visibility='hidden'};" +
  'w.postMessage({canvas:o,ink:i,move:m},[o]);' +
  "return function(){w.terminate();c.remove();s.style.visibility=''}" +
  '}catch(e){}};'
