import DraftFields from './DraftFields'

const modes = [
  ['expense', 'Расход'],
  ['income', 'Доход'],
  ['plan', 'Платёж'],
]

export default function TransactionForm({ mode, onModeChange, categories, today, onAddCategory, onAddTransaction, onAddObligation }) {
  return <section className="operation-form" aria-label="Добавить операцию">
    <div className="switch" role="group" aria-label="Режим формы">
      {modes.map(([value, label]) => <button key={value} type="button" aria-pressed={mode === value}
        onClick={() => onModeChange(value)}>{label}</button>)}
      {mode === 'plan' && <p className="payment-hint">
        Запланируй будущий платёж. Plink зарезервирует нужную сумму, чтобы ты случайно её не потратил.
      </p>}
    </div>
    {['expense', 'income'].map(type => <div key={type} hidden={mode !== type}>
      <DraftFields type={type} categories={categories[type]} today={today}
        onAddCategory={onAddCategory} onSubmitDraft={onAddTransaction} />
    </div>)}
    <div hidden={mode !== 'plan'}>
      <DraftFields type="plan" categories={categories.expense} onSubmitDraft={onAddObligation} />
    </div>
  </section>
}
