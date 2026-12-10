const mouths = {
  happy: 'M19 24q5 7 10 0',
  neutral: 'M21 25q3 1 6 0',
  thinking: 'M24 26q2-3 5-2',
}

export default function CoinMascot({ mood = 'neutral', size = 24, className }) {
  const thinking = mood === 'thinking'

  return <svg viewBox="0 0 48 48" width={size} height={size} className={className}
    aria-hidden="true" focusable="false" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10 23q-4 4-7 0m35 0q4 4 7 0M18 36l-2 7h-4m17-7 2 7h4"
      stroke="var(--coin-limbs)" strokeWidth="2.2" />
    <g stroke="var(--coin-ink)">
      <circle cx="24" cy="21" r="17" fill="var(--coin)" strokeWidth="1.8" />
      <circle cx="24" cy="21" r="13.8" strokeWidth="1.3" fill="none" />
      <g transform={thinking ? 'translate(1.6 -1)' : undefined} fill="var(--coin-ink)" stroke="none">
        <circle cx="19.5" cy="19.5" r="1.6" />
        <circle cx="28.5" cy="19.5" r="1.6" />
      </g>
      {thinking && <path d="M26 14q2-2 5 0" strokeWidth="1.6" />}
      <path d={mouths[mood] ?? mouths.neutral} strokeWidth="2" />
    </g>
  </svg>
}
