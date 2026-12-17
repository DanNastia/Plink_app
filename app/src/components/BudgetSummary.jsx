import CoinMascot from './CoinMascot'
import ContextHint from './ContextHint'
import { useRef, useState } from 'react'
import { displayDate } from './budgetView'
import { money } from './money'

const metricIcons = {
  balance: 'M3 7l13-4 2 4M3 7h17v13H3z M20 11h-5v5h5',
  reserve: 'M6 10h12v10H6z M8 10V7a4 4 0 0 1 8 0v3 M12 14v2',
  days: 'M4 5h16v15H4z M8 3v4m8-4v4M4 10h16 M8 14h3',
}

function MetricIcon({ type }) {
  return <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d={metricIcons[type]} />
  </svg>
}

export default function BudgetSummary({ budget, budgetError, balanceKop, nextIncomeDate, onSaveDate, onOpenOperation, children }) {
  const reserveCard = useRef(null)
  const [date, setDate] = useState(nextIncomeDate ?? '')
  const [message, setMessage] = useState('')
  const [editing, setEditing] = useState(false)
  const available = budget?.status === 'available'

  const share = available && Number.isSafeInteger(balanceKop) && balanceKop > 0 && Number.isSafeInteger(budget.freeKop)
    ? Math.max(0, Math.min(100, budget.freeKop / balanceKop * 100))
    : null

  return <section className="summary" aria-label="Сводка бюджета">
    <div className="limit">
      <div className="limit-main">
        <h2>Можно потратить сегодня <ContextHint label="Как рассчитывается дневной бюджет?">
          Plink вычитает из баланса резерв на платежи и распределяет доступные деньги по дням до следующего поступления
        </ContextHint></h2>
        {available ? <>
          <strong className="daily-amount">{money(budget.dailyLimitKop)}</strong>
          <div className="free-share">
            <div className="share-label"><span>Свободно <b>{money(budget.freeKop)}</b></span>
              {share !== null && <span>{Math.round(share)}%</span>}
            </div>
            {share !== null && <div className="share-track" aria-hidden="true"><i style={{ width: share + '%' }} /></div>}
            <small>{share === null ? 'Доля не определена' : 'Доля баланса после вычета резерва'}</small>
            {budget.deficitKop > 0 && <p className="shortfall mascot-note"><CoinMascot mood="worried" size={64} /><span>Не хватает <b>{money(budget.deficitKop)}</b></span></p>}
          </div>
        </> : <p>{budgetError ?? 'Укажите будущую дату поступления.'}</p>}
      </div>
      <div className="date-area">
        <div className="date-label"><MetricIcon type="days" /><span>До поступления{available && <> · <b>{budget.days} дн.</b></>}</span> <ContextHint label="Зачем указывать дату следующего поступления?">
            Укажи, когда ожидаешь следующий доход. По этой дате Plink рассчитает, на сколько дней распределить деньги
          </ContextHint></div>
        <div className="line"><strong>{nextIncomeDate ? displayDate(nextIncomeDate) : 'Дата не указана'}</strong>
          <button className="secondary" aria-expanded={editing} onClick={() => {
            setDate(nextIncomeDate ?? '')
            setEditing(!editing)
            setMessage('')
          }}>{editing ? 'Закрыть' : 'Изменить'}</button>
        </div>
        {editing && <form onSubmit={async event => {
          event.preventDefault()
          const error = await onSaveDate(date)
          setMessage(error ?? 'Дата сохранена.')
          if (!error) setEditing(false)
        }}>
          <label>Дата поступления<input required type="date" value={date} onChange={event => {
            setDate(event.target.value)
            setMessage('')
          }} /></label><button>Применить дату</button>
        </form>}
        <small role="status">{message}</small>
      </div>
    </div>
    {children}
    <dl className="metrics">
      <div><dt><MetricIcon type="balance" />Баланс</dt><dd>{money(balanceKop)}</dd></div>
      {available && <div ref={reserveCard}><dt className="reserve-label"><MetricIcon type="reserve" />В резерве <ContextHint anchorRef={reserveCard} label="Как рассчитывается резерв?">
        Сюда входят неоплаченные платежи со сроком раньше следующего поступления, в том числе просроченные. Список обязательных платежей находится в разделе «Операции».
      </ContextHint></dt><dd>{money(budget.reserveKop)}</dd></div>}
    </dl>
    <button className="add-operation" type="button" onClick={onOpenOperation}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" focusable="false">
        <path d="M12 5v14M5 12h14" />
      </svg>
      Добавить операцию
    </button>
  </section>
}
