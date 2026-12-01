import DraftFields from './DraftFields'

export default function TransactionForm({ type, onTypeChange, categories, today, onAddCategory, onAddTransaction }) {
  return <section className="operation-form" aria-label="Добавить операцию">
    <div className="switch">{[['expense', 'Расход'], ['income', 'Доход']].map(([value, title]) =>
      <button key={value} type="button" aria-pressed={type === value} onClick={() => onTypeChange(value)}>{title}</button>)}</div>
    <DraftFields type={type} categories={categories[type]} today={today} onAddCategory={onAddCategory} onSubmitDraft={onAddTransaction} />
  </section>
}
