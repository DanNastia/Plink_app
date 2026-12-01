import { parseAmountKop } from '../finance.js'
import { createInitialState } from '../storage.js'

export function openingAmount(raw) {
  return /^0+(?:[.,]0{1,2})?$/.test(raw) ? 0 : parseAmountKop(raw)
}

export function newBudget(raw, date) {
  const amountKop = openingAmount(raw)
  const state = createInitialState()
  if (amountKop > 0) state.transactions.push({
    id: crypto.randomUUID(), type: 'income', categoryId: 'opening',
    amountKop, date, comment: 'Начальный остаток',
  })
  return state
}
