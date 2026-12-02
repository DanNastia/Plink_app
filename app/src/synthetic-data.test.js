import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { categories, resolveCategories } from './categories.js'
import { validateState, loadState, updateState } from './storage.js'
import { calculateBudget, forecastPurchase } from './budget-rules.js'
import { calculateBalanceKop } from './finance.js'
import { expenseRows } from './components/budgetView.js'

const root = new URL('../../data/synthetic/', import.meta.url)
async function json(path) {
  return JSON.parse(await readFile(new URL(path, root), 'utf8'))
}

test('В поставке присутствуют manifest, независимые эталоны и десять граничных случаев', async () => {
  const manifest = await json('manifest.json')
  assert.equal(manifest.synthetic, true)
  assert.ok(await json('expected-results.json'))
  const files = await readdir(root, { recursive: true })
  const edgeIds = files.flatMap(file => file.match(/\be\d{2}(?=\.json$)/ig) ?? [])
  assert.deepEqual(edgeIds.map(id => id.toLowerCase()).sort(),
    Array.from({ length: 10 }, (_, i) => 'e' + String(i + 1).padStart(2, '0')))
})

const targets = [
  // Доход, расход, резерв, дни, покупка, лимит до и после (рубли).
  [16700,3700,4000,20,3000,450,300],
  [26000,7500,8500,25,5000,400,200],
  [42600,10600,8000,20,12000,1200,600],
  [5300,3500,600,6,900,200,50],
  [6100,3600,4000,10,1000,0,0],
  [0,0,0,0,0,0,0],
]

for (const [index, target] of targets.entries()) {
  const id = 's0' + (index + 1)
  test(id + ': схема, независимый расчёт, статистика и цикл хранения', async () => {
    const state = await json(id + '/state.json')
    const manifest = await json('manifest.json')
    const today = manifest.today
    const original = JSON.stringify(state)
    validateState(state, categories)
    const memory = new Map()
    const storage = { getItem: key => memory.get(key) ?? null, setItem: (key,value) => memory.set(key,value) }
    const locks = { request: async (_, action) => action() }
    await updateState(() => state, categories, storage, locks)
    assert.deepEqual(loadState(categories, storage), state)
    const [income,expense,reserve,days,price,limit,afterLimit] = target
    const totals = { income: 0, expense: 0 }
    const month = new Map()
    for (const tx of state.transactions) {
      assert.ok(tx.date <= today)
      totals[tx.type] += tx.amountKop
      if (tx.type === 'expense' && tx.date.slice(0,7) === today.slice(0,7)) {
        month.set(tx.categoryId,(month.get(tx.categoryId) ?? 0) + tx.amountKop)
      }
    }
    assert.deepEqual(totals,{ income: income*100, expense: expense*100 })
    const balanceKop = totals.income - totals.expense
    assert.equal(calculateBalanceKop(state.transactions),balanceKop)
    const input = { ...state, today, balanceKop }
    const budget = calculateBudget(input)
    const reserved = state.obligations.filter(p => p.paidTransactionId === null && p.dueDate < state.nextIncomeDate)
      .reduce((sum,p) => sum+p.amountKop,0)
    assert.equal(reserved,reserve*100)
    if (days) {
      assert.equal((Date.parse(state.nextIncomeDate)-Date.parse(today))/86400000, days)
      const free = balanceKop-reserved
      const before = {status:'available',days,reserveKop:reserved,freeKop:free,deficitKop:Math.max(0,-free),dailyLimitKop:limit*100}
      assert.deepEqual(budget,before)
      const remaining = free-price*100
      assert.deepEqual(forecastPurchase(input,price*100),{status:'available',before,
        after:{...before,freeKop:remaining,deficitKop:Math.max(0,-remaining),dailyLimitKop:afterLimit*100}})
    } else {
      assert.deepEqual(state.transactions,[])
      assert.deepEqual(state.obligations,[])
      assert.equal(state.nextIncomeDate,null)
      assert.deepEqual(forecastPurchase(input,100),{status:'unavailable'})
    }
    const catalog = resolveCategories(categories,state.customCategories).expense
    const rows = expenseRows(state.transactions,catalog,today)
    const total = [...month.values()].reduce((sum,value) => sum+value,0)
    assert.equal(rows.length,month.size)
    for (const [key,amount] of month) {
      const title = catalog.find(([id]) => id === key)[1]
      const row = rows.find(row => row.title === title)
      assert.equal(row.amountKop,amount)
      assert.ok(Math.abs(row.percent - amount*100/total) < 1e-9)
    }
    assert.equal(JSON.stringify(state),original)
  })
}
