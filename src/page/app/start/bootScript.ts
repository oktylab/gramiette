import { ACCENT_IDS, DEFAULT_ACCENT } from '@/config/accent'

// Theme, accent, text size and motion as this phone remembers them, before the first paint and before any bundle: the same
// result as applyTheme, applyAccent and applyDisplay have later.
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
