import test from 'node:test'
import assert from 'node:assert/strict'
import { newBudget } from './newBudget.js'
import { loadState, updateState } from '../storage.js'
import { calculateBalanceKop } from '../finance.js'
import { categories } from '../categories.js'

const date = '2026-12-01'
test('Положительный остаток создаёт один доход с уникальным id, ноль — пустой бюджет', () => {
  const state = newBudget('15000,12', date)
  const [entry] = state.transactions
  assert.ok(entry.id)
  assert.deepEqual(state, { nextIncomeDate: null, obligations: [], transactions: [{
    id: entry.id, date, categoryId: 'opening', type: 'income', comment: 'Начальный остаток', amountKop: 1500012,
  }] })
  assert.notEqual(newBudget('15000.12', date).transactions[0].id, entry.id)
  assert.equal(calculateBalanceKop(state.transactions), 1500012)
  assert.deepEqual(newBudget('0,00', date), { transactions: [], obligations: [], nextIncomeDate: null })
})

test('Сброс заменяет только финансовую запись после успешного сохранения', async () => {
  const old = newBudget('100', date)
  old.nextIncomeDate = '2026-12-10'
  old.obligations.push({ id: 'p', title: 'Жильё', categoryId: 'home', amountKop: 3000, dueDate: date, paidTransactionId: null })
  const values = new Map([['plink.v1', JSON.stringify(old)], ['plink.theme', 'dark']])
  const storage = { getItem: key => values.get(key), setItem() { throw Error('quota') } }
  const next = newBudget('15.5', date)
  await assert.rejects(updateState(() => next, categories, storage))
  assert.deepEqual(loadState(categories, storage), old)
  storage.setItem = (key, value) => values.set(key, value)
  await updateState(() => next, categories, storage)
  assert.deepEqual(loadState(categories, storage), next)
  assert.equal(values.get('plink.theme'), 'dark')
})
test('Неверный остаток отклоняется', () => {
  for (const raw of ['', '-1', 'abc', '1e2', '1.234', '90071992547410']) {
    assert.throws(() => newBudget(raw, date))
  }
})
