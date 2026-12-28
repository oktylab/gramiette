import type { Browser } from './textSize'

const REDUCED = '(prefers-reduced-motion: reduce)'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The app's own switch does what the one of the phone does: whoever asks the browser for less motion hears yes.
class LessMotion {
  private isOn = false
  private readonly answering = new WeakSet<Browser>()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  set(isOn: boolean, browser: Browser): void {
    this.isOn = isOn
    browser.document.documentElement.classList.toggle('reduce-motion', isOn)
    if (this.answering.has(browser)) return
    this.answering.add(browser)
    const ask = browser.matchMedia.bind(browser)
    browser.matchMedia = (query) => {
      const answer = ask(query)
      return this.isOn && query === REDUCED ? yes(answer) : answer
    }
  }
}

export const lessMotion = new LessMotion()

export const reducedMotion = (browser: Browser = window): boolean => browser.matchMedia(REDUCED).matches

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The same answer with `matches` saying yes: who listens still listens to the real one.
function yes(answer: MediaQueryList): MediaQueryList {
  return new Proxy(answer, {
    get(target, key): unknown {
      if (key === 'matches') return true
      const value: unknown = Reflect.get(target, key)
      return typeof value === 'function' ? value.bind(target) : value
    },
  })
}
