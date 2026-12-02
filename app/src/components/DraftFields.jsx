import { useId, useState } from 'react'

export default function DraftFields({ categories, today, type, onAddCategory, onSubmitDraft }) {
  const id = useId()
  const isPlan = type === 'plan'
  const [amount, setAmount] = useState('')
  const [categoryId, setCategory] = useState('')
  const [categoryDraft, setCategoryDraft] = useState(null)
  const [categoryError, setCategoryError] = useState('')
  const editingCategory = categoryDraft !== null
  const defaultDate = isPlan ? '' : today
  const [selectedDate, setDate] = useState(null)
  const date = selectedDate ?? defaultDate
  const [text, setText] = useState('')
  const [feedback, setFeedback] = useState('')
  const [attempted, setAttempted] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [previousType, setPreviousType] = useState(type)
  if (previousType !== type) {
    setPreviousType(type)
    setCategoryDraft(null)
    setCategoryError('')
    setAttempted(false)
    setSaveError('')
    setFeedback('')
    if (!categories.some(([id]) => id === categoryId)) setCategory('')
  }

  async function finishCategory() {
    const { id, error } = await onAddCategory(type, categoryDraft)
    if (error) {
      setCategoryError(error)
      return
    }
    setCategory(id)
    setCategoryDraft(null)
    setCategoryError('')
  }

  return <form noValidate={!isPlan} className={attempted ? 'show-errors' : undefined} onChange={() => {
    setFeedback('')
    setSaveError('')
  }} onSubmit={async event => {
    event.preventDefault()
    if (editingCategory) return
    if (!isPlan && !event.currentTarget.checkValidity()) {
      setAttempted(true)
      event.currentTarget.querySelector(':invalid')?.focus()
      return
    }
    const fields = isPlan
      ? { title: text.trim(), rawAmount: amount, categoryId, dueDate: date }
      : { type, rawAmount: amount, categoryId, date, comment: text }
    const error = await onSubmitDraft(fields)
    if (error != null) {
      setFeedback('')
      setSaveError(error || 'Не удалось сохранить запись.')
      return
    }
    setAttempted(false)
    setSaveError('')
    setFeedback(isPlan ? 'Платёж сохранён.' : fields.type === 'income' ? 'Доход добавлен' : 'Расход добавлен')

    setAmount('')
    setCategory('')
    setDate(null)
    setText('')
  }}>
    {isPlan && <label>Название<input required pattern=".*\S.*" value={text} onChange={e => setText(e.target.value)} /></label>}
    <div className="fields">
      <label>Сумма, ₽<input aria-describedby={id + '-amount'} required inputMode="decimal" pattern="(?!0+([.,]0+)?$)[0-9]+([.,][0-9]{1,2})?" title="Введите положительную сумму, например 12,34" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0,00" />
        <small id={id + '-amount'} className="input-error">Введите положительную сумму, например 12,34.</small></label>
      <label>Категория<select aria-describedby={id + '-category'} required value={editingCategory ? '+new' : categoryId} onChange={e => {
        setCategoryError('')
        if (e.target.value === '+new') setCategoryDraft('')
        else {
          setCategoryDraft(null)
          setCategory(e.target.value)
        }
      }}>
        <option value="">Выберите категорию</option>{categories.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        {!isPlan && <option value="+new">+ Своя категория…</option>}
      </select><small id={id + '-category'} className="input-error">Выберите категорию.</small></label>
    </div>
    {editingCategory && <div className="stack">
      <label>Название категории<input autoFocus value={categoryDraft} onChange={event => {
        setCategoryDraft(event.target.value)
        setCategoryError('')
      }} onKeyDown={event => {
        if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
          event.preventDefault()
          finishCategory()
        }
      }} /></label>
      {categoryError && <small role="alert">{categoryError}</small>}
      <div className="fields">
        <button type="button" onClick={finishCategory}>Добавить</button>
        <button type="button" className="secondary" onClick={() => setCategoryDraft(null)}>Отмена</button>
      </div>
    </div>}
    <label>{isPlan ? 'Срок оплаты' : 'Дата'}<input aria-describedby={isPlan ? undefined : id + '-date'} type="date" required max={isPlan ? undefined : today} value={date} onChange={e => setDate(e.target.value)} />
      {!isPlan && <small id={id + '-date'} className="input-error">Укажите дату не позднее сегодняшней.</small>}</label>
    {!isPlan && <label>Комментарий (необязательно)<input value={text} onChange={e => setText(e.target.value)} /></label>}
    <button disabled={editingCategory}>{isPlan ? 'Сохранить платёж' : type === 'income' ? 'Добавить доход' : 'Добавить расход'}</button>
    {saveError && <small role="alert">{saveError}</small>}
    <small role="status" className={isPlan ? undefined : 'operation-success'}>{feedback}</small>
  </form>
}
