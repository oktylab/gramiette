// Plain markup and styles, so it is drawn with the page and before any script. The mark and the empty bar have
// the size and the place they have on Android's launch screen, so the two are one picture.
export const BOOT_MARKUP =
  '<div id="boot" role="progressbar" aria-label="Portion">' +
  '<svg viewBox="232 222 580 580" fill="currentColor" aria-hidden="true"><path d="M326 450A196 196 0 1 1 522 646H446V710A60 60 0 0 1 326 710ZM592 450A70 70 0 1 0 452 450A70 70 0 1 0 592 450Z"/></svg>' +
  '<div class="track"><i id="boot-bar"></i></div></div>'

const DARK = 'background:#000;color:#f4f4f5'
const LIGHT = 'background:#f4f4f5;color:#0f0f10'

export const BOOT_CSS =
  `#boot{position:fixed;inset:0;z-index:2147483000;${DARK};transition:opacity .2s ease-out}` +
  `:root[data-theme="light"] #boot{${LIGHT}}` +
  `@media (prefers-color-scheme:light){:root:not([data-theme="dark"]) #boot{${LIGHT}}}` +
  '#boot.out{opacity:0;pointer-events:none}' +
  '#boot[hidden]{display:none}' +
  '#boot svg{position:absolute;left:50%;top:50%;width:87px;height:87px;margin:-43.5px 0 0 -43.5px}' +
  // The line is a shade of the ink and no opacity: nothing on this screen fades in and out.
  '#boot .track{position:absolute;left:50%;top:calc(50% + 66px);width:100px;height:4px;margin-left:-50px;border-radius:2px;overflow:hidden;background:color-mix(in srgb,currentColor 16%,transparent)}' +
  '#boot i{display:block;height:100%;border-radius:2px;background:currentColor;transform:translateX(-100%);transition:transform .35s cubic-bezier(.2,.7,.2,1)}'
