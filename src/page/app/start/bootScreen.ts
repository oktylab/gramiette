import { MARK_CSS, MARK_PICTURE, MARK_SCRIPT } from '@/page/mark/markPicture'

// One of its moves, by chance, for as long as the screen is there.
const MOVES =
  "(function(){var b=document.getElementById('boot'),end=__moveMark(b.firstElementChild);" +
  "if(end)b.addEventListener('gone',end)})()"

// Plain markup and styles, so it is drawn with the page and before any bundle. The mark has the size and the place it has
// on Android's launch screen, so the two are one picture.
export const BOOT_MARKUP =
  '<div id="boot" role="progressbar" aria-label="Gramiette">' +
  `<div class="mark" style="--mark:116px">${MARK_PICTURE}</div></div><script>${MARK_SCRIPT}${MOVES}</script>`

const DARK = 'background:#100f0f;color:#f5f4f3'
const LIGHT = 'background:#fcfbfa;color:#1f1d1b'

export const BOOT_CSS =
  `${MARK_CSS}#boot{position:fixed;inset:0;z-index:2147483000;${DARK};transition:opacity .2s ease-out}` +
  `:root[data-theme="light"] #boot{${LIGHT}}` +
  `@media (prefers-color-scheme:light){:root:not([data-theme="dark"]) #boot{${LIGHT}}}` +
  '#boot.out{opacity:0;pointer-events:none}' +
  '#boot[hidden]{display:none}' +
  '#boot .mark{position:absolute;left:50%;top:50%;margin:-58px 0 0 -58px}'
