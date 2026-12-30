import { ACCENT_IDS, DEFAULT_ACCENT } from '@/config/accent'

const LEAVES_IN_MS = 220

const screen = (): HTMLElement | null => document.getElementById('boot')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class BootCover {
  private done = 0

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get isHeld(): boolean {
    return screen()?.dataset.hold !== undefined
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(done: number): void {
    const boot = screen()
    if (!boot || boot.dataset.leaving) return
    this.done = Math.max(this.done, Math.min(1, done))
    boot.dataset.hold = '1'
    boot.setAttribute('aria-valuenow', String(Math.round(this.done * 100)))
  }

  readonly leave = (): void => {
    const boot = screen()
    if (!boot || boot.dataset.leaving) return
    this.show(1)
    boot.dataset.leaving = '1'
    boot.classList.add('out')
    setTimeout(() => {
      boot.dispatchEvent(new Event('gone'))
      boot.remove()
    }, LEAVES_IN_MS)
  }
}

export const bootCover = new BootCover()

export const BOOT_SCRIPT =
  'try{var d=document.documentElement,s=localStorage;' +
  "var t=s.getItem('app-theme');if(t!=='dark'&&t!=='light')t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';d.setAttribute('data-theme',t);" +
  `var a=s.getItem('app-accent');if(${JSON.stringify(ACCENT_IDS.filter((id) => id !== DEFAULT_ACCENT))}.indexOf(a)>=0)d.setAttribute('data-accent',a);` +
  "var p=JSON.parse(s.getItem('app-display')||'{}')||{};" +
  "if(p.motion==='less')d.classList.add('reduce-motion');" +
  'var z={smallest:.82,small:.9,large:1.12,larger:1.25,largest:1.4},k=z[p.text]||0;' +
  "if(!k&&window.CSS&&CSS.supports&&CSS.supports('font','-apple-system-body')){d.style.font='-apple-system-body';k=parseFloat(getComputedStyle(d).fontSize)/17;d.style.font='';k=k>0&&isFinite(k)?Math.min(1.4,Math.max(.82,Math.round(k*100)/100)):0}" +
  "if(k&&k!==1){d.style.fontSize=Math.round(k*100)+'%';d.style.setProperty('--text-k',k)}" +
  '}catch(e){}'
