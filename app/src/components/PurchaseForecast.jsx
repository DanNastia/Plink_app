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

  return <section className="purchase-forecast" aria-labelledby="forecast-title">
    <div className="forecast-heading">
      <div>
        <h2 id="forecast-title">А если купить? <ContextHint label="Как работает прогноз покупки?">
          Введи цену, чтобы увидеть, как покупка повлияет на дневной бюджет. Деньги останутся на балансе, а запись в журнале не появится
        </ContextHint></h2>
        <p className="forecast-intro">Сравни дневной лимит до и после покупки.</p>
      </div>
      {showForecast && <CoinMascot mood="thinking" size={64} className="forecast-coin" />}
    </div>
    <button className="secondary" disabled={!available} aria-expanded={showForecast} onClick={toggle}>
      {showForecast ? 'Закрыть' : 'Проверить покупку'}
    </button>
    {!available && <p className="forecast-note">Прогноз доступен после выбора будущей даты поступления.</p>}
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
      <div aria-live="polite" aria-atomic="true" className="forecast-results">
        {result && <dl>
          {[['Сейчас', result.before], ['После покупки', result.after]].map(([label, values]) =>
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                <strong>{money(values.dailyLimitKop)}</strong> <span>в день</span>
                <small className={values.deficitKop > 0 ? 'forecast-warning' : undefined}>
                  {values.deficitKop > 0 && <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24"
                    fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
                    <path d="M12 3 22 21H2Z M12 9v5m0 2v2" />
                  </svg>}
                  Дефицит {money(values.deficitKop)}
                </small>
              </dd>
            </div>)}
        </dl>}
      </div>
      <p className="forecast-note">Это только прогноз. Твой баланс и реальные операции не изменятся.</p>
    </div>}
  </section>
}
