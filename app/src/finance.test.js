import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseAmountKop, sumIncomeKop, sumExpenseKop, calculateBalanceKop } from './finance.js'

test('переводит рубли и десятичные доли в целые копейки', () => {
  for (const [input, expected] of [['100', 10000], ['0,01', 1], ['12.3', 1230], ['12,34', 1234]]) {
    assert.equal(parseAmountKop(input), expected)
  }
})

test('отклоняет неверный формат суммы', () => {
  for (const input of ['', 'текст', '-1', '+1', '1e2', '1,234', 12.34, null]) {
    assert.throws(() => parseAmountKop(input), TypeError)
  }
})

test('проверяет ноль и точную верхнюю границу суммы', () => {
  assert.equal(parseAmountKop('90071992547409.91'), Number.MAX_SAFE_INTEGER)
  for (const input of ['0', '0,00', '90071992547409.92']) {
    assert.throws(() => parseAmountKop(input), RangeError)
  }
})

test('суммирует несколько доходов и расходов раздельно', () => {
  const journal = [
    { type: 'income', amountKop: 10000 }, { type: 'expense', amountKop: 2500 },
    { type: 'income', amountKop: 1234 }, { type: 'expense', amountKop: 5 },
  ]
  assert.equal(sumIncomeKop(journal), 11234)
  assert.equal(sumExpenseKop(journal), 2505)
  assert.equal(calculateBalanceKop(journal), 8729)
})

test('пустой журнал даёт нули, расход без дохода даёт отрицательный баланс', () => {
  for (const calculate of [sumIncomeKop, sumExpenseKop, calculateBalanceKop]) {
    assert.equal(calculate([]), 0)
  }
  assert.equal(calculateBalanceKop([{ type: 'expense', amountKop: 5000 }]), -5000)
})

test('неизвестный тип операции отклоняется каждым расчётом', () => {
  for (const calculate of [sumIncomeKop, sumExpenseKop, calculateBalanceKop]) {
    assert.throws(() => calculate([{ type: 'transfer', amountKop: 1 }]), TypeError)
  }
})

for (const [type, sum] of [['income', sumIncomeKop], ['expense', sumExpenseKop]]) {
  test(type + ': проверяет суммы записей и переполнение итога', () => {
    for (const amountKop of [-1, 0, 0.5, NaN, Infinity, '100', Number.MAX_SAFE_INTEGER + 1]) {
      assert.throws(() => sum([{ type, amountKop }]), RangeError)
    }
    const journal = [{ type, amountKop: Number.MAX_SAFE_INTEGER }]
    assert.equal(sum(journal), Number.MAX_SAFE_INTEGER)
    journal.push({ type, amountKop: 1 })
    assert.throws(() => sum(journal), RangeError)
    assert.throws(() => calculateBalanceKop(journal), RangeError)
  })
}
