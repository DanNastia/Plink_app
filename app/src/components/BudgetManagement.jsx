import { useRef, useState } from 'react'
import { openingAmount } from './newBudget.js'

export default function BudgetManagement({ onReset }) {
  const dialog = useRef(null)
  const [amount, setAmount] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  let invalid = ''
  try {
    openingAmount(amount)
  } catch (reason) {
    invalid = reason.message
  }

  function open() {
    setAmount('')
    setConfirmed(false)
    setError('')
    setNotice('')
    dialog.current.showModal()
  }

  function submit(event) {
    event.preventDefault()
    if (invalid || !confirmed) return
    const failure = onReset(amount)
    if (failure) {
      setError(failure)
      return
    }
    dialog.current.close()
    setNotice('Новый бюджет успешно создан')
  }

  return <section className="budget-management">
    <h2>Управление бюджетом</h2>
    <button className="secondary" onClick={open}>Начать заново</button>
    <small role="status">{notice}</small>
    <dialog ref={dialog} aria-labelledby="reset-title" aria-describedby="reset-warning">
      <form onSubmit={submit}>
        <h2 id="reset-title">Начать бюджет заново?</h2>
        <p id="reset-warning">Все доходы, расходы и обязательные платежи будут удалены. Отменить это действие нельзя</p>
        <label>Новый начальный остаток, ₽
          <input required inputMode="decimal" value={amount} aria-describedby="reset-hint reset-invalid"
            aria-invalid={Boolean(amount && invalid)} onChange={event => {
              setAmount(event.target.value)
              setError('')
            }} />
        </label>
        <small id="reset-hint">Можно указать 0 ₽</small>
        <small id="reset-invalid" className="field-error">{amount && invalid}</small>
        <label className="reset-confirm"><input type="checkbox" checked={confirmed}
          onChange={event => setConfirmed(event.target.checked)} />Подтверждаю удаление данных</label>
        {error && <p role="alert">{error}</p>}
        <button disabled={Boolean(invalid) || !confirmed}>Удалить данные и начать заново</button>
        <button type="button" className="secondary" onClick={() => dialog.current.close()}>Отмена</button>
      </form>
    </dialog>
  </section>
}
