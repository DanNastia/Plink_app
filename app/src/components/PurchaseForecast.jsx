import CoinMascot from './CoinMascot'
import ContextHint from './ContextHint'
import { useState } from 'react'
import { money } from './money'

export default function PurchaseForecast({ available, onForecast }) {
  const [open, setOpen] = useState(false)
  const [price, setPrice] = useState('')
  const [edited, setEdited] = useState(false)
  const [emptyError, setEmptyError] = useState(false)
  const showForecast = open && available
  let result
  let errorMessage = emptyError ? 'Введите стоимость покупки' : null
  if (showForecast && price !== '') {
    try {
      result = onForecast(price)
    } catch (error) {
      errorMessage = error.message
    }
  }

  function toggle() {
    setOpen(!open)
    setPrice('')
    setEmptyError(false)
    setEdited(false)
  }

  return <section><h2>{showForecast && <CoinMascot mood="thinking" size={32} className="forecast-coin" />}А если купить? <ContextHint label="Как работает прогноз покупки?">
          Введи цену, чтобы увидеть, как покупка повлияет на дневной бюджет. Деньги останутся на балансе, а запись в журнале не появится
        </ContextHint></h2>
    <button disabled={!available} aria-expanded={showForecast} onClick={toggle}>{showForecast ? 'Закрыть' : 'Проверить покупку'}</button>
    {!available && <p>Прогноз доступен после выбора будущей даты поступления.</p>}
    {showForecast && <div className="forecast">
      <label>Стоимость покупки, ₽<input aria-invalid={Boolean(errorMessage)}
        aria-describedby={errorMessage ? 'price-error' : undefined} inputMode="decimal"
        value={price} onChange={event => {
          setEdited(true)
          setEmptyError(false)
          setPrice(event.target.value)
        }} onBlur={event => {
          if (!event.relatedTarget?.closest('.hint-button')) setEmptyError(edited && !price)
        }} /></label>
      {errorMessage && <p className="field-error" id="price-error">{errorMessage}</p>}
      {result && <dl>{[['Сейчас', result.before], ['После покупки', result.after]].map(([label, values]) =>
        <div key={label}><dt>{label}</dt><dd>{money(values.dailyLimitKop)} в день</dd><small>Дефицит {money(values.deficitKop)}</small></div>)}</dl>}
    </div>}
  </section>
}
