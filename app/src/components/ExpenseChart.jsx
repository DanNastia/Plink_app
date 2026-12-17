import CoinMascot from './CoinMascot'
import { useState } from 'react'
import { money } from './money'

const percent = new Intl.NumberFormat('ru-RU', { style: 'percent', maximumFractionDigits: 1 })
const categoryColors = new Map([
  ['Продукты', 'light-dark(var(--navy), #91A9DA)'], ['ЖКХ', 'var(--champagne)'], ['Транспорт', 'var(--gold)'],
  ['Еда вне дома', 'light-dark(var(--sapphire), #7189BB)'], ['Бары и рестораны', 'var(--taupe)'], ['Подарки', '#839BC7'],
  ['Здоровье', '#B17F28'], ['Одежда', '#627AA7'], ['Развлечения', '#F1D89C'],
  ['Образование', '#967F68'], ['Связь и подписки', '#A8BCD9'],
  ['Бытовые покупки', '#D69D43'], ['Прочее', '#838492'],
])

function categoryColor(title) {
  if (categoryColors.has(title)) return categoryColors.get(title)
  let hash = 0
  for (const letter of title) hash = (Math.imul(hash, 31) + letter.codePointAt(0)) >>> 0
  return `hsl(${hash % 2 ? 218 : 40} 48% ${45 + hash % 37}%)`
}

// Angles run clockwise from noon. Both boundaries use the same end points
// as the adjacent slice, even when a share is smaller than one pixel.
function point(radius, share) {
  const angle = share * Math.PI / 50
  return [100 + radius * Math.sin(angle), 100 - radius * Math.cos(angle)].join(' ')
}

function segmentPath(start, share) {
  const end = start + share
  const large = share > 50 ? 1 : 0
  return `M ${point(96, start)} A 96 96 0 ${large} 1 ${point(96, end)}
    L ${point(74, end)} A 74 74 0 ${large} 0 ${point(74, start)} Z`
}

export default function ExpenseChart({ rows, month }) {
  const [selection, setSelection] = useState(null)
  const selected = rows.find(row => row.title === selection)
  const amount = money(selected?.amountKop ?? rows.reduce((sum, row) => sum + row.amountKop, 0))
  function toggle(title) {
    setSelection(previous => previous === title ? null : title)
  }

  let start = 0
  const segments = []
  for (const row of rows) {
    segments.push({ row, color: categoryColor(row.title), path: segmentPath(start, row.percent) })
    start += row.percent
  }
  return <section className="expense-chart">
    <h2>Расходы за месяц</h2>
    <div className="donut">
      <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
        {rows.length === 0 && <circle cx="100" cy="100" r="85" fill="none" stroke="var(--chart-track)" strokeWidth="22" />}
        {segments.map(({ row, color, path }) =>
          <g key={row.title} className={selected && selected !== row ? 'dimmed' : undefined}
            onClick={() => toggle(row.title)}>
            {rows.length === 1
              ? <circle cx="100" cy="100" r="85" fill="none" stroke={color} strokeWidth="22" />
              : <path d={path} fill={color} stroke="var(--surface)" strokeWidth=".7" paintOrder="stroke fill" />}
          </g>)}
      </svg>
      <div className="donut-center" role="status" aria-atomic="true">
        <span>{selected?.title ?? 'Всего расходов'}</span>
        <strong className={amount.length > 12 ? 'long-amount' : undefined}>{amount}</strong>
        <small>{selected ? percent.format(selected.percent / 100) : month}</small>
      </div>
    </div>
    {rows.length === 0 ? <p className="donut-empty mascot-note"><CoinMascot mood="sleepy" size={96} /><span>В этом месяце пока нет расходов</span></p>
      : <ul className="donut-legend" aria-label="Категории расходов">{segments.map(({ row, color }) =>
        <li key={row.title}>
          <button type="button" aria-pressed={selected === row} onClick={() => toggle(row.title)}>
            <i aria-hidden="true" style={{ backgroundColor: color }} />
            <span>{row.title}</span>
            <span className="donut-figures">{money(row.amountKop)}<small>{percent.format(row.percent / 100)}</small></span>
          </button>
        </li>)}</ul>}
  </section>
}
