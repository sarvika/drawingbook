/**
 * Sets a text field's height to fit its text, between `rows` and `maxRows` lines; past `maxRows` it scrolls. The field
 * is border-box, so its height holds the text, the padding and the border.
 */
export function fitHeight(el: HTMLTextAreaElement, rows: number, maxRows: number): void {
  const style = window.getComputedStyle(el)
  const px = (v: string) => Number.parseFloat(v) || 0
  const line = px(style.lineHeight) || 20
  const border = px(style.borderTopWidth) + px(style.borderBottomWidth)
  const pad = px(style.paddingTop) + px(style.paddingBottom) + border
  el.style.height = 'auto'
  const height = Math.min(Math.max(el.scrollHeight + border, rows * line + pad), maxRows * line + pad)
  el.style.height = `${height}px`
  el.style.overflowY = el.scrollHeight + border > height ? 'auto' : 'hidden'
}
