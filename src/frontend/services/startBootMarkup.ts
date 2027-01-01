import { DEFAULT_ACCENT } from '@/shared/config/settings/accents'
import { ACCENT_IDS } from '@/shared/enums/accents'
import { LOOK_SCREEN, LOOK_TEXT_SIZE } from '@/frontend/config/look/look'
import { STORAGE_KEYS } from '@/frontend/config/storageKeys'
import { MOVING_MARK } from '@/frontend/config/mark/movingMark.gen'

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
  `<div class="mark" style="--mark:116px">${MOVING_MARK}</div></div>`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function bootCss(): string {
  const ground = (is: 'light' | 'dark'): string => `background:${LOOK_SCREEN[is].ground};color:${LOOK_SCREEN[is].ink}`
  return (
    '.mark{width:var(--mark);height:var(--mark)}' +
    '.mark svg{display:block;width:100%;height:100%;overflow:visible}' +
    '.reduce-motion .mark *{animation:none!important}' +
    '@media (prefers-reduced-motion:reduce){.mark *{animation:none!important}}' +
    `#boot{position:fixed;inset:0;z-index:2147483000;${ground('dark')};transition:opacity .2s ease-out}` +
    `:root[data-theme="light"] #boot{${ground('light')}}` +
    `@media (prefers-color-scheme:light){:root:not([data-theme="dark"]) #boot{${ground('light')}}}` +
    '#boot.out{opacity:0;pointer-events:none}' +
    '#boot[hidden]{display:none}' +
    '#boot .mark{position:absolute;left:50%;top:50%;margin:-58px 0 0 -58px}'
  )
}
