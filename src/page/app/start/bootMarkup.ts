import { MARK_PICTURE } from '@/page/wait/markPicture'

const MOVES =
  "(function(){var b=document.getElementById('boot'),end=__moveMark(b.firstElementChild);" +
  "if(end)b.addEventListener('gone',end)})()"

const MARK_SCRIPT =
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

export const BOOT_MARKUP =
  '<div id="boot" role="progressbar" aria-label="Gramiette">' +
  `<div class="mark" style="--mark:116px">${MARK_PICTURE}</div></div><script>${MARK_SCRIPT}${MOVES}</script>`

const DARK = 'background:#100f0f;color:#f5f4f3'

const LIGHT = 'background:#fcfbfa;color:#1f1d1b'

const MARK_CSS =
  '.mark{position:relative;width:var(--mark);height:var(--mark)}' +
  '.mark svg{display:block;width:100%;height:100%}' +
  '.mark canvas{position:absolute;max-width:none;left:50%;top:50%;width:calc(var(--mark)*512/232);height:calc(var(--mark)*512/232);' +
  'transform:translate(-50%,-50%);pointer-events:none}'

export const BOOT_CSS =
  `${MARK_CSS}#boot{position:fixed;inset:0;z-index:2147483000;${DARK};transition:opacity .2s ease-out}` +
  `:root[data-theme="light"] #boot{${LIGHT}}` +
  `@media (prefers-color-scheme:light){:root:not([data-theme="dark"]) #boot{${LIGHT}}}` +
  '#boot.out{opacity:0;pointer-events:none}' +
  '#boot[hidden]{display:none}' +
  '#boot .mark{position:absolute;left:50%;top:50%;margin:-58px 0 0 -58px}'
