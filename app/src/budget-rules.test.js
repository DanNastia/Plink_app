import assert from 'node:assert/strict'
import { test } from 'node:test'
import { calculateBudget, forecastPurchase } from './budget-rules.js'

const plan = Object.freeze({ dueDate: '2026-05-12', amountKop: 30000, paidTransactionId: null })
const input = Object.freeze({
  today: '2026-05-10', nextIncomeDate: '2026-05-13',
  balanceKop: 90000, obligations: Object.freeze([plan]),
})
const expected = {
  status: 'available', days: 3, reserveKop: 30000,
  freeKop: 60000, deficitKop: 0, dailyLimitKop: 20000,
}

test('контрольный бюджет и повторяемый прогноз покупки 150 ₽', () => {
  assert.deepEqual(calculateBudget(input), expected)
  for (let attempt = 0; attempt < 2; attempt++) {
    assert.deepEqual(forecastPurchase(input, 15000), {
      status: 'available', before: expected,
      after: { ...expected, freeKop: 45000, dailyLimitKop: 15000 },
    })
  }
})

test('резерв включает просроченные платежи и исключает оплаченные и будущий период', () => {
  const obligations = [
    plan, { ...plan, dueDate: '2026-05-09', amountKop: 1234 },
    { ...plan, paidTransactionId: 't1' }, { ...plan, dueDate: '2026-05-13' },
    { ...plan, dueDate: '2026-05-14' },
  ]
  assert.equal(calculateBudget({ ...input, obligations }).reserveKop, 31234)
})

test('без действующего периода бюджет и прогноз недоступны', () => {
  for (const nextIncomeDate of [null, input.today, '2026-05-09']) {
    const period = { ...input, nextIncomeDate }
    assert.deepEqual(calculateBudget(period), { status: 'unavailable' })
    assert.deepEqual(forecastPurchase(period, 15000), { status: 'unavailable' })
  }
})

test('считает календарные дни через границы месяца и года, включая високосный февраль', () => {
  for (const [today, nextIncomeDate, days] of [
    ['2026-12-31', '2027-01-01', 1], ['2028-02-28', '2028-03-01', 2],
    ['2026-02-28', '2026-03-01', 1],
  ]) {
    assert.equal(calculateBudget({ ...input, today, nextIncomeDate, obligations: [] }).days, days)
  }
})

test('лимит округляется вниз до копейки, нулевой и отрицательный баланс допустимы', () => {
  for (const [balanceKop, dailyLimitKop, deficitKop] of [[10000, 3333, 0], [0, 0, 0], [-5000, 0, 5000]]) {
    const budget = calculateBudget({ ...input, obligations: [], balanceKop })
    assert.equal(budget.dailyLimitKop, dailyLimitKop)
    assert.equal(budget.deficitKop, deficitKop)
  }
})

test('покупка на всю свободную сумму и сверх неё обнуляет лимит', () => {
  for (const [price, deficit] of [[60000, 0], [65000, 5000]]) {
    const { after } = forecastPurchase(input, price)
    assert.equal(after.dailyLimitKop, 0)
    assert.equal(after.deficitKop, deficit)
    assert.equal(after.freeKop, 60000 - price)
  }
})

test('отклоняет неверные даты и цены', () => {
  assert.throws(() => calculateBudget({ ...input, today: '10.05.2026' }), TypeError)
  assert.throws(() => calculateBudget({ ...input, nextIncomeDate: '2026-02-30' }), RangeError)
  for (const price of [0, -1, 1.5, NaN, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => forecastPurchase(input, price), RangeError)
  }
})

test('отклоняет переполнение резерва, свободных средств и прогноза', () => {
  const max = Number.MAX_SAFE_INTEGER
  assert.throws(() => calculateBudget({ ...input, obligations: [plan, { ...plan, amountKop: max }] }), RangeError)
  assert.throws(() => calculateBudget({ ...input, balanceKop: -max }), RangeError)
  assert.throws(() => forecastPurchase({ ...input, balanceKop: -max, obligations: [] }, 1), RangeError)
})
