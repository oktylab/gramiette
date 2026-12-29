const LEAVES_IN_MS = 220

const screen = (): HTMLElement | null => document.getElementById('boot')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Moves the bar of the boot screen, and takes the screen away once the first real one can draw.
class BootBar {
  private done = 0

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // While the app unpacks its tables the screen stays, past the usual limit.
  get isHeld(): boolean {
    return screen()?.dataset.hold !== undefined
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // From 0 to 1. The bar never goes back.
  show(done: number): void {
    const boot = screen()
    if (!boot || boot.dataset.leaving) return
    this.done = Math.max(this.done, Math.min(1, done))
    boot.dataset.hold = '1'
    boot.setAttribute('aria-valuenow', String(Math.round(this.done * 100)))
    const bar = document.getElementById('boot-bar')
    if (bar) bar.style.transform = `translateX(${(this.done - 1) * 100}%)`
  }

  readonly leave = (): void => {
    const boot = screen()
    if (!boot || boot.dataset.leaving) return
    this.show(1)
    boot.dataset.leaving = '1'
    boot.classList.add('out')
    setTimeout(() => boot.remove(), LEAVES_IN_MS)
  }
}

export const bootBar = new BootBar()
