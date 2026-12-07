// Эталоны спецификации; этот модуль не импортирует проверяемые функции.
const targets = {
  s01: [13000,4000,20,3000], s02: [18500,8500,25,5000],
  s03: [32000,8000,20,12000], s04: [1800,600,6,900], s05: [2500,4000,10,1000],
}
export function expected(profile) {
  const unavailable = { status: 'unavailable' }
  if (!targets[profile.id]) return { balanceKop: 0, purchaseKop: null, budget: unavailable, forecast: null, monthExpenses: {}, monthTotalKop: 0 }
  const [balance,reserve,days,price] = targets[profile.id]
  function budget(freeKop) {
    return { status: 'available', days, reserveKop: reserve*100, freeKop,
      dailyLimitKop: Math.floor(Math.max(0,freeKop)/days), deficitKop: Math.max(0,-freeKop) }
  }
  const before = budget((balance-reserve)*100)
  const after = budget(before.freeKop-price*100)
  const monthExpenses = {}
  profile.groups.forEach((key,i) => { monthExpenses[key] = [94832,35168,85075,54925][i]*profile.factor })
  const [,key,rub] = profile.plans[0]
  monthExpenses[key] = (monthExpenses[key] ?? 0) + rub*100
  return { balanceKop: balance*100, purchaseKop: price*100, budget: before,
    forecast: { status: 'available', before, after }, monthExpenses, monthTotalKop: 270000*profile.factor+rub*100 }
}
