import { DEFAULT_ACCENT } from '@/shared/config/settings/accents'
import { ACCENT_IDS } from '@/shared/enums/accents'
import { LOOK_SCREEN, LOOK_TEXT_SIZE } from '@/frontend/config/look/look'
import { STORAGE_KEYS } from '@/frontend/config/storageKeys'
import { uiMarkPicture } from '@/frontend/utils/ui/uiMarkPicture'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function bootScript(): string {
  const { theme, accent, display } = STORAGE_KEYS
  const { scales, apple } = LOOK_TEXT_SIZE
  const accents = JSON.stringify(ACCENT_IDS.filter((id) => id !== DEFAULT_ACCENT))
  return (
    'try{var d=document.documentElement,s=localStorage;' +
    `var t=s.getItem('${theme}');if(t!=='dark'&&t!=='light')t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';d.setAttribute('data-theme',t);` +
    `var a=s.getItem('${accent}');if(${accents}.indexOf(a)>=0)d.setAttribute('data-accent',a);` +
    `var p=JSON.parse(s.getItem('${display}')||'{}')||{};` +
    "if(p.motion==='less')d.classList.add('reduce-motion');" +
    `var z=${JSON.stringify(scales)},k=z[p.text]||0;` +
    `if(!k&&window.CSS&&CSS.supports&&CSS.supports('font','${apple.font}')){d.style.font='${apple.font}';k=parseFloat(getComputedStyle(d).fontSize)/${apple.usualPx};d.style.font='';k=k>0&&isFinite(k)?Math.min(${scales.largest},Math.max(${scales.smallest},Math.round(k*100)/100)):0}` +
    "if(k&&k!==1){d.style.fontSize=Math.round(k*100)+'%';d.style.setProperty('--text-k',k)}" +
    '}catch(e){}'
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const bootMarkup = (): string =>
  '<div id="boot" role="progressbar" aria-label="Gramiette">' +
  `<div class="mark" style="--mark:116px">${uiMarkPicture()}</div></div><script>${markScript()}` +
  "(function(){var b=document.getElementById('boot'),end=__moveMark(b.firstElementChild);" +
  "if(end)b.addEventListener('gone',end)})()</script>"

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function bootCss(): string {
  const ground = (is: 'light' | 'dark'): string => `background:${LOOK_SCREEN[is].ground};color:${LOOK_SCREEN[is].ink}`
  return (
    '.mark{position:relative;width:var(--mark);height:var(--mark)}' +
    '.mark svg{display:block;width:100%;height:100%}' +
    '.mark canvas{position:absolute;max-width:none;left:50%;top:50%;width:calc(var(--mark)*512/232);height:calc(var(--mark)*512/232);' +
    'transform:translate(-50%,-50%);pointer-events:none}' +
    `#boot{position:fixed;inset:0;z-index:2147483000;${ground('dark')};transition:opacity .2s ease-out}` +
    `:root[data-theme="light"] #boot{${ground('light')}}` +
    `@media (prefers-color-scheme:light){:root:not([data-theme="dark"]) #boot{${ground('light')}}}` +
    '#boot.out{opacity:0;pointer-events:none}' +
    '#boot[hidden]{display:none}' +
    '#boot .mark{position:absolute;left:50%;top:50%;margin:-58px 0 0 -58px}'
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const markScript = (): string =>
  'window.__moveMark=function(h,m){try{' +
  "if(document.documentElement.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion:reduce)').matches)return;" +
  "var d=document,s=h.querySelector('svg'),c=d.createElement('canvas'),w=new Worker('/engine/mark.js');" +
  "c.setAttribute('aria-hidden','true');h.appendChild(c);" +
  'c.width=c.height=Math.round(c.offsetWidth*Math.max(2,devicePixelRatio));' +
  "var p=d.createElement('canvas').getContext('2d');p.fillStyle=getComputedStyle(h).color;p.fillRect(0,0,1,1);" +
  'var i=Array.from(p.getImageData(0,0,1,1).data).slice(0,3).map(function(v){return v/255}),' +
  "o=c.transferControlToOffscreen();w.onmessage=function(){s.style.visibility='hidden'};" +
  'w.postMessage({canvas:o,ink:i,move:m},[o]);' +
  "return function(){w.terminate();c.remove();s.style.visibility=''}" +
  '}catch(e){}};'
