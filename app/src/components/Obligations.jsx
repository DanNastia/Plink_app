import CoinMascot from './CoinMascot'
import ContextHint from './ContextHint'
import { useState } from 'react'
import { displayDate } from './budgetView.js'
import { money } from './money'

const paymentSuccess = 'Платёж оплачен.'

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

export default function Obligations({ plans, transactions, categories, today, nextIncomeDate, onPay, onCancel }) {
  const [message, setMessage] = useState('')
  return <section><h2>Обязательные платежи <ContextHint label="Как работает обязательный платёж?">
          Чтобы запланировать платёж, выбери «Платёж» вверху раздела «Операции». После оплаты расход появится в истории операций в «Аналитике».
        </ContextHint></h2>
    {plans.length === 0 && <p>Обязательных платежей пока нет.</p>}
    {plans.map(plan => <div className="plan" key={plan.id}>
      <div className="line"><strong>{plan.title}</strong><b>{money(plan.amountKop)}</b></div>
      <small>{categories.find(([id]) => id === plan.categoryId)?.[1]}</small>
      <p>До {displayDate(plan.dueDate)} · {planStatus(plan, today, nextIncomeDate, transactions)}</p>
      {plan.paidTransactionId === null && <div className="actions">
        <button onClick={async () => setMessage(await onPay(plan.id) ?? paymentSuccess)}>Оплатить</button>
        <button className="secondary" onClick={async () => setMessage(await onCancel(plan.id) ?? 'План отменён.')}>Отменить план</button>
      </div>}
    </div>)}
    <small role="status">{message === paymentSuccess && <CoinMascot mood="celebrate" size={20} className="payment-coin" />}{message}</small>
  </section>
}
