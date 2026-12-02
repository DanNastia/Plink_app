import ContextHint from './ContextHint'
import { useState } from 'react'
import DraftFields from './DraftFields'
import { displayDate } from './budgetView.js'
import { money } from './money'

function planStatus(plan, today, nextIncomeDate, transactions) {
  if (plan.paidTransactionId !== null) {
    const payment = transactions.find(entry => entry.id === plan.paidTransactionId)
    return payment ? 'Оплачено · ' + displayDate(payment.date) : 'Оплачено'
  }
  const parts = []
  if (nextIncomeDate) parts.push(plan.dueDate < nextIncomeDate ? 'В резерве' : 'Вне текущего резерва')
  if (plan.dueDate < today) parts.push('Просрочен')
  return parts.length ? parts.join(' · ') : 'Запланировано'
}

export default function Obligations({ plans, transactions, categories, today, nextIncomeDate, onAdd, onPay, onCancel }) {
  const [message, setMessage] = useState('')
  return <section><h2>Обязательные платежи <ContextHint label="Как работает обязательный платёж?">
          Добавь платёж, который планируешь оплатить. Когда отметишь его оплаченным, Plink запишет расход
        </ContextHint></h2>
    {plans.length === 0 && <p>Обязательных платежей пока нет.</p>}
    {plans.map(plan => <div className="plan" key={plan.id}>
      <div className="line"><strong>{plan.title}</strong><b>{money(plan.amountKop)}</b></div>
      <small>{categories.find(([id]) => id === plan.categoryId)?.[1]}</small>
      <p>До {displayDate(plan.dueDate)} · {planStatus(plan, today, nextIncomeDate, transactions)}</p>
      {plan.paidTransactionId === null && <div className="actions">
        <button onClick={async () => setMessage(await onPay(plan.id) ?? 'Платёж оплачен.')}>Оплатить</button>
        <button className="secondary" onClick={async () => setMessage(await onCancel(plan.id) ?? 'План отменён.')}>Отменить план</button>
      </div>}
    </div>)}
    <small role="status">{message}</small>
    <details><summary>Добавить платёж</summary>
      <DraftFields type="plan" categories={categories} onSubmitDraft={onAdd} />
    </details>
  </section>
}
