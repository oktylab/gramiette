// Every text, icon and picture, without the grounds they stand on: those are there from the first moment.
export function contentIn(element: Element): Element[] {
  return [element, ...element.querySelectorAll('*')].filter(
    (one) =>
      !one.parentElement?.closest('svg') &&
      (one.matches('svg') ||
        !one.childElementCount ||
        [...one.childNodes].some((node) => node instanceof Text && !!node.data.trim())),
  )
}
