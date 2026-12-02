import { useState } from 'react'
import { displayDate } from './budgetView'
import { money } from './money'

export default function BudgetSummary({ budget, budgetError, balanceKop, nextIncomeDate, onSaveDate, onStartOperation }) {
  const [date, setDate] = useState(nextIncomeDate ?? '')
  const [message, setMessage] = useState('')
  const [editing, setEditing] = useState(false)
  const available = budget?.status === 'available'

  return <section className="summary" aria-label="Сводка бюджета">
    <div className="limit">
      <h2>Доступно в день</h2>
      {available ? <>
        <strong>{money(budget.dailyLimitKop)}</strong>
        <small>Дней до поступления · {budget.days}</small>
      </> : <small>{budgetError ?? 'Укажите будущую дату поступления.'}</small>}
    </div>
    <dl>
      <div><dt>Остаток</dt><dd>{money(balanceKop)}</dd></div>
      {available && <>
        <div><dt>В резерве</dt><dd>{money(budget.reserveKop)}</dd></div>
        <div><dt>Свободно</dt><dd>{money(budget.freeKop)}</dd></div>
        {budget.deficitKop > 0 && <div><dt>Не хватает</dt><dd>{money(budget.deficitKop)}</dd></div>}
      </>}
    </dl>
    <div className="date-area">
      <small>Следующее поступление</small>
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
    <div className="quick-actions">
      <button onClick={() => onStartOperation('income')}>+ Доход</button>
      <button className="secondary" onClick={() => onStartOperation('expense')}>− Расход</button>
    </div>
  </section>
}
