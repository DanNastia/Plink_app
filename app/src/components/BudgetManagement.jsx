import { useRef, useState } from 'react'
import { openingAmount } from './newBudget.js'

export default function BudgetManagement({ onReset }) {
  const dialog = useRef(null)
  const [pending, setPending] = useState(false)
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

  async function submit(event) {
    event.preventDefault()
    if (pending || invalid || !confirmed) return
    setPending(true)
    const failure = await onReset(amount)
    setPending(false)
    if (failure) {
      setError(failure)
      return
    }
    dialog.current.close()
    setNotice('Новый бюджет успешно создан')
  }

  return <div className="budget-management">
    <button className="reset-link" aria-haspopup="dialog" onClick={open}>Начать бюджет заново</button>
    <small role="status">{notice}</small>
    <dialog inert={pending} onCancel={event => { if (pending) event.preventDefault() }} ref={dialog} aria-labelledby="reset-title" aria-describedby="reset-warning">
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
  </div>
}
