const smile = 'M40 53q7 11 14 0'
const moods = {
  neutral: { label: 'Спокойная монетка', mouth: 'M43 56q4 2 8 0' },
  happy: { label: 'Радостная монетка', mouth: smile },
  thinking: { label: 'Задумчивая монетка', mouth: 'M42 54q4-4 9 0' },
  running: { label: 'Убегающая монетка', mouth: smile, arms: 'M17 43 7 32M83 43l9-8' },
  worried: { label: 'Обеспокоенная монетка', mouth: 'M41 57q6-10 12 0' },
  sleepy: { label: 'Сонная монетка', eyes: 'M30 43q5 6 10 0M54 43q5 6 10 0' },
  celebrate: { label: 'Ликующая монетка', eyes: 'M30 45q5-10 10 0M54 45q5-10 10 0', mouth: smile, arms: 'M16 43 6 25M83 43l11-19' },
}

export default function CoinMascot({ mood = 'neutral', size = 24, className, decorative = true, animated = false }) {
  const pose = Object.hasOwn(moods, mood) ? moods[mood] : moods.neutral

  return <svg viewBox="0 0 100 100" width={size} height={size} className={className} data-coin-motion={animated ? mood : undefined}
    focusable="false" aria-hidden={decorative || undefined} role={decorative ? undefined : 'img'}
    aria-label={decorative ? undefined : pose.label} fill="none" strokeLinecap="round" strokeLinejoin="round">
    <g className="coin-figure">
      <g stroke="var(--coin-limbs)" strokeWidth="2.5">
        {mood === 'running' ? <>
          <path className="coin-back-leg" d="M39 79 25 94h-7" />
          <path className="coin-front-leg" d="M61 79l12 14h8" />
        </> : <path d="M37 78v17h-7M60 78v17h7" />}
        <path d={pose.arms ?? 'M15 50q-8 9-2 17M84 50q5 10 0 17'} />
      </g>
      <g stroke="var(--coin-outline)" strokeWidth="1.8">
        <circle cx="53" cy="46" r="35.5" fill="#D9AE55" />
        <circle cx="47" cy="46" r="35.5" fill="var(--coin)" />
        <circle cx="47" cy="46" r="28.7" stroke="#BC9B50" strokeWidth="1.25" />
      </g>
      <g fill="#EBB878">
        <ellipse cx="27.5" cy="53" rx="4.8" ry="2.9" />
        <ellipse cx="66.5" cy="53" rx="4.8" ry="2.9" />
      </g>
      {pose.eyes ? <path d={pose.eyes} stroke="var(--coin-ink)" strokeWidth="2.2" /> :
        <g fill="var(--coin-ink)">
          <ellipse cx="35" cy="42.5" rx="2.65" ry="4.2" />
          <ellipse cx="59" cy="42.5" rx="2.65" ry="4.2" />
        </g>}
      {pose.mouth ? <path d={pose.mouth} stroke="var(--coin-ink)" strokeWidth="2.2" /> :
        <ellipse cx="47" cy="57" rx="3" ry="4" fill="var(--coin-outline)" />}
      {mood === 'thinking' && <>
        <path d="M81 57q-15 19-28 1l-1-2" stroke="var(--coin-outline)" strokeWidth="2.4" />
        <path d="M86 10c0-5 8-5 8 0 0 3-4 3-4 7m0 3v.2" stroke="var(--coin-limbs)" strokeWidth="1.8" />
      </>}
      {mood === 'worried' && <>
        <path d="m30 34 8-3m18 0 8 3" stroke="var(--coin-ink)" strokeWidth="1.9" />
        <path d="M71 20c-1 4-5 7-4 10 1 4 7 4 8 0 1-3-3-7-4-10Z" fill="#9EBDBD" />
      </>}
      <g stroke="var(--coin-accent)" strokeWidth="1.9">
        {mood === 'running' && <path d="M2 75h12M5 82h9" />}
        {mood === 'sleepy' && <path d="M81 11h7l-7 10h7m4-16h4l-4 6h4" />}
        {mood === 'celebrate' && <path d="M2 17h10m-5-5v10m81-7h10m-5-5v10" />}
      </g>
    </g>
  </svg>
}
