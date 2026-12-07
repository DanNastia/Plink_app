// Целые рубли в исходных таблицах, целые копейки в состоянии.
export const profiles = [
  { id: 's01', sources: [['family',8500],['stipend',6400],['income_gifts',1800]], groups: ['transport','eating_out','custom-art','education'], custom: ['expense','custom-art','Мастерская'], factor: 1, days: 20,
    plans: [['Практикум','education',500],['Взнос мастерской','custom-art',1000],['Занятия','education',3000],['Связь','subscriptions',400]] },
  { id: 's02', sources: [['family',13000],['stipend',8000],['salary',5000]], groups: ['food','custom-laundry','household','transport'], custom: ['expense','custom-laundry','Прачечная'], factor: 2, days: 25,
    plans: [['Учебники','education',1100],['Коммунальный счёт','home',1500],['Общежитие','home',7000],['Стирка','custom-laundry',200]] },
  { id: 's03', sources: [['salary',20000],['stipend',4600],['custom-lessons',18000]], groups: ['food','transport','clothing','eating_out'], custom: ['income','custom-lessons','Частные уроки'], factor: 3, days: 20,
    plans: [['Рабочая обувь','clothing',1000],['Связь','subscriptions',500],['Аренда','home',7500],['Проездной','transport',950]] },
  { id: 's04', sources: [['family',2500],['stipend',2300],['income_gifts',500]], groups: ['food','transport','education','custom-print'], custom: ['expense','custom-print','Печать чертежей'], factor: 1, days: 6,
    plans: [['Материалы','education',300],['Печать','custom-print',200],['Билет','transport',400],['Связь','subscriptions',350]] },
  { id: 's05', sources: [['salary',3000],['stipend',2400],['family',700]], groups: ['health','food','transport','other'], factor: 1, days: 10,
    plans: [['Лекарства','health',400],['Коммунальный счёт','home',1500],['Лечение','health',2500],['Учебники','education',800]] },
  { id: 's06' },
]

import { shift } from './build-state.mjs'
export function edges(today) {
  function transaction(id,type,categoryId,amountKop,date=today) {
    return { id,type,categoryId,amountKop,date,comment:'' }
  }
  function state(balance=10000,days=1) {
    return { transactions: balance ? [transaction('opening','income','opening',balance)] : [],
      obligations: [], nextIncomeDate: shift(today,days) }
  }
  function plan(id,amountKop,offset) {
    return { id,title:'План '+id,categoryId:'home',amountKop,dueDate:shift(today,offset),paidTransactionId:null }
  }
  const reserve = state()
  reserve.obligations.push(plan('p1',4000,-1),plan('p2',6000,1))
  const payment = state()
  payment.obligations.push(plan('p1',4000,0))
  const debt = state(0)
  debt.transactions.push(transaction('food','expense','food',5000))
  const stats = state(0)
  stats.transactions.push(transaction('a','expense','food',3000),transaction('b','expense','transport',7000),
    transaction('c','expense','food',9000,shift(today.slice(0,7)+'-01',-1)))
  const invalid = state(0)
  invalid.transactions.push(transaction('x','expense','custom-missing',100))
  return [
    ['e01',state(10000,0),'budget',{status:'unavailable',balanceKop:10000}],
    ['e02',state(10000,-1),'forecast',{purchaseKop:100,status:'unavailable'}],
    ['e03',state(10000,3),'budget',{dailyLimitKop:3333}],
    ['e04',state(1),'forecast',{purchaseKop:1,beforeLimitKop:1,afterLimitKop:0,deficitKop:0}],
    ['e05',reserve,'budget',{reserveKop:4000,dailyLimitKop:6000}],
    ['e06',payment,['pay:p1','pay:p1'],{balanceKop:6000,reserveKop:0,expenseCount:1}],
    ['e07',debt,'budget',{balanceKop:-5000,dailyLimitKop:0,deficitKop:5000}],
    ['e08',stats,'statistics',{food:30,transport:70}],
    ['e09',invalid,'validateState',{error:'TypeError'}],
    ['e10',['1,234','12,34'],'parseAmountKop',[{error:'TypeError'},{amountKop:1234}]],
  ]
}
