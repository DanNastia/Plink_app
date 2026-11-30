import assert from 'node:assert/strict'
import { test } from 'node:test'
import { expenseRows } from './components/budgetView.js'

const today = '2026-11-30'
const categories = [['food', 'Продукты'], ['home', 'ЖКХ'], ['transport', 'Транспорт']]

function expense(categoryId, amountKop, date = today) {
  return { type: 'expense', date, categoryId, amountKop }
}

test('100 ₽ за продукты и 300 ₽ за ЖКХ дают 25% и 75%', () => {
  assert.deepEqual(expenseRows([expense('food', 10000), expense('home', 30000)], categories, today), [
    { title: 'Продукты', amountKop: 10000, percent: 25 },
    { title: 'ЖКХ', amountKop: 30000, percent: 75 },
  ])
})

test('пустой журнал и месяц только с доходами дают пустую диаграмму', () => {
  const income = { type: 'income', amountKop: 100000, categoryId: 'stipend', date: today }
  assert.deepEqual(expenseRows([], categories, today), [])
  assert.deepEqual(expenseRows([income], categories, today), [])
})

test('доход и расходы другого месяца или года исключаются из сумм и долей', () => {
  const entries = [
    expense('food', 150, '2026-11-01'),
    expense('home', 5000, '2026-10-31'),
    expense('home', 7000, '2025-11-30'),
    { type: 'income', date: today, categoryId: 'opening', amountKop: 10000 },
  ]
  assert.deepEqual(expenseRows(entries, categories, today), [
    { title: 'Продукты', amountKop: 150, percent: 100 },
  ])
})

test('несколько покупок одной категории суммируются с точностью до копейки', () => {
  const entries = Object.freeze([
    Object.freeze(expense('food', 1234)), Object.freeze(expense('food', 66)),
    Object.freeze(expense('home', 2600)),
  ])
  const rows = expenseRows(entries, categories, today)
  assert.deepEqual(rows.map(row => [row.title, row.amountKop]), [['Продукты', 1300], ['ЖКХ', 2600]])
  assert.ok(Math.abs(rows[0].percent - 100 / 3) < 1e-12)
  assert.ok(Math.abs(rows[1].percent - 200 / 3) < 1e-12)
})
