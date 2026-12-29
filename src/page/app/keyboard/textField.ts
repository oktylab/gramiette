const TEXT_TYPES = ['text', 'search', 'email', 'url', 'tel', 'number', 'password']

export function isTextField(element: Element | null): element is HTMLInputElement | HTMLTextAreaElement {
  return (
    element instanceof HTMLTextAreaElement || (element instanceof HTMLInputElement && TEXT_TYPES.includes(element.type))
  )
}
