import test from 'node:test'
import assert from 'node:assert/strict'
import { categories } from './categories.js'
import { validateState, loadState, updateState } from './storage.js'
import { expenseRows } from './components/budgetView.js'
import { calculateBalanceKop } from './finance.js'

const date = '2026-05-10'
function entry(type, categoryId) {
  return { id: categoryId, type, categoryId, amountKop: 100, date, comment: '' }
}
function plan(categoryId) {
  return { id: 'plan-' + categoryId, categoryId, title: categoryId, amountKop: 100, dueDate: date, paidTransactionId: categoryId }
}
function memory(state) {
  const values = new Map([['plink.v1', JSON.stringify(state)]])
  return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
}
test('Прежние категории и ссылки на оплаченные расходы загружаются', () => {
  const expenses = ['food', 'home', 'transport']
  const transactions = [...expenses.map(id => entry('expense', id)), ...['stipend', 'opening'].map(id => entry('income', id))]
  const state = { transactions, obligations: expenses.map(plan), nextIncomeDate: null }
  assert.deepEqual(loadState(categories, memory(state)), state)
})
test('Все категории проходят запись, чтение, расчёт баланса и месячных долей', async () => {
  const transactions = Object.entries(categories).flatMap(([type, rows]) => rows.map(([id]) => entry(type, id)))
  const state = { transactions, obligations: categories.expense.map(([id]) => plan(id)), nextIncomeDate: null }
  const store = memory({ transactions: [], obligations: [], nextIncomeDate: null })
  await updateState(() => state, categories, store)
  assert.deepEqual(loadState(categories, store), state)
  assert.equal(calculateBalanceKop(transactions), -700)
  const rows = expenseRows(transactions, categories.expense, date)
  assert.equal(rows.length, 13)
  assert.deepEqual(rows.at(-1), { title: 'Прочее', amountKop: 100, percent: 100 / 1300 * 100 })
  assert.throws(() => validateState({ ...state, transactions: [entry('expense', 'unknown')] }, categories), TypeError)
})
