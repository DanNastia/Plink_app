export function shift(date, days) {
  const d = new Date(date + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  const result = d.toISOString().split('T')[0]
  if (result.length !== 10) throw Error('Дата вне диапазона YYYY-MM-DD')
  return result
}

export function build(profile, seed, today) {
  const state = { transactions: [], obligations: [], nextIncomeDate: null }
  if (!profile.days) return state
  const { id, sources, plans, factor, groups, custom } = profile
  if (custom) {
    const [type, key, title] = custom
    state.customCategories = { income: [], expense: [] }
    state.customCategories[type].push([key,title])
  }
  state.nextIncomeDate = shift(today, profile.days)
  const month = today.slice(0,7)
  const previous = shift(month + '-01', -1).slice(0,7)
  const day = Number(today.slice(-2))
  const slots = []
  // Отрицательные номера обозначают прошлый месяц: -30 = 1-е, -3 = 28-е.
  function add(slot, type, categoryId, amountKop, comment = '') {
    const date = slot < 0 ? shift(previous + '-01', slot + 30)
      : shift(month + '-01', Math.floor((slot - 1) * (day - 1) / 24))
    const entry = { type, categoryId, amountKop, date, comment }
    slots.push({ slot, entry })
    return entry
  }
  sources.forEach(([key, rub], i) => add([-30,3,15][i], 'income', key, rub * 100))
  const amounts = [13545,6455,21000,9000,17832,12168,31000,19000,42000,8000,26575,13425,35000,15000,27500,22500]
  let random = (seed + Number(id.slice(1))) >>> 0
  if (seed !== 3822) {
    for (let group = 0; group < 4; group++) {
      const indices = [4+group,8+group,12+group]
      for (let i = 2; i > 0; i--) {
        random = (Math.imul(1664525, random) + 1013904223) >>> 0
        const a = indices[i], b = indices[random % (i+1)]
        ;[amounts[a], amounts[b]] = [amounts[b], amounts[a]]
      }
    }
  }
  const dates = [-23,-17,-10,-3,2,4,6,8,10,12,14,16,18,20,22,24]
  dates.forEach((slot,i) => add(slot,'expense',groups[i%4],amounts[i]*factor))
  const [title, key, rub] = plans[0]
  const payment = add(19,'expense',key,rub*100,title)
  state.transactions = slots.sort((a,b) => a.slot-b.slot).map(({entry},i) => {
    entry.id = id + '-t' + String(i+1).padStart(2,'0')
    return entry
  })
  const due = [payment.date,shift(today,-2),shift(today,1),state.nextIncomeDate]
  state.obligations = plans.map(([title,categoryId,rub],i) => ({
    id: id + '-p0' + (i+1), title, categoryId, amountKop: rub*100,
    dueDate: due[i], paidTransactionId: i === 0 ? payment.id : null,
  }))
  return state
}
