import { useLayoutEffect, useRef } from 'react'
import { sections } from './sections'

export default function Navigation({ active, onSelect }) {
  const nav = useRef(null)
  useLayoutEffect(() => {
    const element = nav.current
    const root = document.documentElement
    function measure() {
      const bottom = matchMedia('(max-width: 1023px)').matches
      root.style.setProperty('--nav-space', bottom ? element.offsetHeight + 'px' : '0px')
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    measure()
    return () => {
      observer.disconnect()
      root.style.removeProperty('--nav-space')
    }
  }, [])

  return <nav ref={nav} aria-label="Разделы Plink">{sections.map(section =>
    <button type="button" key={section.id} aria-current={active === section.id ? 'page' : undefined} onClick={() => onSelect(section)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={section.path} /></svg>
      {section.label}
    </button>
  )}</nav>
}
