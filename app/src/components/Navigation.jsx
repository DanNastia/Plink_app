import { sections } from './sections'

export default function Navigation({ active, onSelect }) {
  return <nav aria-label="Разделы Plink">{sections.map(({ id, label, path }) =>
    <button key={id} aria-current={active === id ? 'page' : undefined} onClick={() => onSelect(id)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
      {label}
    </button>
  )}</nav>
}
