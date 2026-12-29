export type Align = 'left' | 'center' | 'right'

export const POPOVER_ALIGN: Record<Align, string> = {
  left: 'left-0 right-auto origin-bottom-left',
  center: 'left-1/2 right-auto -translate-x-1/2 origin-bottom',
  right: 'left-auto right-0 origin-bottom-right',
}

export const alignFor = (el: HTMLElement): Align => {
  const box = el.getBoundingClientRect()
  const row = el.closest('ul')!.getBoundingClientRect()
  const center = (box.left + box.width / 2 - row.left) / row.width
  return center < 0.2 ? 'left' : center > 0.8 ? 'right' : 'center'
}
