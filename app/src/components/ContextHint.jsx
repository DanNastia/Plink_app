import { useEffect, useId, useRef, useState } from 'react'

export default function ContextHint({ label, children }) {
  const id = useId()
  const wrapper = useRef(null)
  const [open, setOpen] = useState(false)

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
    <span id={id} className="hint-text" hidden={!open}>{children}</span>
  </span>
}
