import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'

export default function ContextHint({ label, children, anchorRef }) {
  const id = useId()
  const wrapper = useRef(null)
  const panel = useRef(null)
  const [open, setOpen] = useState(false)

  useLayoutEffect(() => {
    if (!open || !anchorRef) return
    const card = anchorRef.current
    const popup = panel.current
    const trigger = wrapper.current
    function position() {
      const gap = 12
      const { clientWidth, clientHeight } = document.documentElement
      const { width, height } = popup.getBoundingClientRect()
      const { right } = card.getBoundingClientRect()
      const button = trigger.getBoundingClientRect()
      const fitsRight = right + gap + width <= clientWidth - gap
      const x = fitsRight ? right + gap : button.left + (button.width - width) / 2
      let y = button.top + (button.height - height) / 2
      if (!fitsRight) {
        const above = button.top - gap - height
        y = above >= gap || button.top > clientHeight - button.bottom
          ? above : button.bottom + gap
      }
      popup.style.left = Math.max(gap, Math.min(x, clientWidth - width - gap)) + 'px'
      popup.style.top = Math.max(gap, Math.min(y, clientHeight - height - gap)) + 'px'
    }
    position()
    const observer = new ResizeObserver(position)
    observer.observe(card)
    observer.observe(popup)
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
    }
  }, [open, anchorRef])

  useEffect(() => {
    if (!open) return
    function outside(event) {
      if (!wrapper.current.contains(event.target)) setOpen(false)
    }
    function onKey(event) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('click', outside, true)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('click', outside, true)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return <span ref={wrapper}>
    <button type="button" className="hint-button"
      aria-label={label} aria-expanded={open} aria-controls={id}
      aria-describedby={open ? id : undefined}
      onClick={() => setOpen(!open)}><span aria-hidden="true">?</span></button>
    <span ref={panel} id={id} className={anchorRef ? 'hint-text floating-hint' : 'hint-text'} hidden={!open}>{children}</span>
  </span>
}
