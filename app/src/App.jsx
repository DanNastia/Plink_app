import BudgetManagement from './components/BudgetManagement'
import { newBudget } from './components/newBudget.js'
import { categories } from './categories.js'
import PwaMenu from './components/PwaMenu'
import Navigation from './components/Navigation'
import { sections } from './components/sections'
import ThemeSwitcher from "./components/ThemeSwitcher"
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { calculateBalanceKop, parseAmountKop } from './finance.js'
import { calculateBudget, forecastPurchase } from './budget-rules.js'
import { categories as builtInCategories, categoryNameKey, resolveCategories } from './categories.js'
import { loadState, saveState } from './storage.js'
import { currentMonth, displayDate, expenseRows, localDate } from './components/budgetView.js'
import BudgetSummary from './components/BudgetSummary'
import TransactionForm from './components/TransactionForm'
import Obligations from './components/Obligations'
import PurchaseForecast from './components/PurchaseForecast'
import ExpenseChart from './components/ExpenseChart'
import TransactionList from './components/TransactionList'
import './App.css'

function readInitialState() {
  try {
    return { state: loadState(builtInCategories), readError: null }
  } catch (error) {
    return { state: null, readError: error.message }
  }
}

function budgetInput(state, today) {
  return {
    balanceKop: calculateBalanceKop(state.transactions),
    obligations: state.obligations,
    nextIncomeDate: state.nextIncomeDate,
    today,
  }
}

function useToday() {
  const [today, setToday] = useState(localDate)
  useEffect(() => {
    let timer
    function refresh() {
      const now = new Date()
      setToday(localDate(now))
      const midnight = new Date(now)
      midnight.setHours(24, 0, 0, 0)
      clearTimeout(timer)
      timer = setTimeout(refresh, midnight - now)
    }
    refresh()
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return today
}

export default function App() {
  const [{ state, readError }, setSession] = useState(readInitialState)
  const saved = useRef(state)
  const today = useToday()

  const [active, setActive] = useState('home')
  const [type, setType] = useState('expense')
  const [budgetVersion, setBudgetVersion] = useState(0)
  const heading = useRef(null)
  const positions = useRef({})
  const navigating = useRef(false)

  function navigate(id) {
    if (active === id) return
    positions.current[active] = window.scrollY
    navigating.current = true
    setActive(id)
  }

  useLayoutEffect(() => {
    if (navigating.current) {
      heading.current.focus({ preventScroll: true })
      window.scrollTo(0, positions.current[active] ?? 0)
      navigating.current = false
    }
  }, [active])

  function startOperation(value) {
    setType(value)
    navigate('operation')
  }

  function commit(change) {
    try {
      const actionDate = localDate()
      const next = change(saved.current, actionDate)
      calculateBudget(budgetInput(next, actionDate))
      saveState(next, builtInCategories)
      saved.current = next
      setSession({ state: next, readError: null })
      return null
    } catch (error) {
      return error.message
    }
  }

  function addCategory(type, rawName) {
    const name = rawName.trim()
    if (!name) return { error: 'Введите название категории.' }
    const custom = saved.current.customCategories ?? { income: [], expense: [] }
    const list = resolveCategories(builtInCategories, custom)[type]
    const existing = list.find(([, title]) => categoryNameKey(title) === categoryNameKey(name))
    if (existing) return { id: existing[0] }

    const id = 'custom-' + crypto.randomUUID()
    const error = commit(previous => ({
      ...previous,
      customCategories: { ...custom, [type]: [...custom[type], [id, name]] },
    }))
    return error ? { error } : { id }
  }

  function addTransaction({ rawAmount, ...fields }) {
    return commit((previous, actionDate) => {
      if (fields.date > actionDate) throw new RangeError('Дата операции не может быть в будущем.')
      const entry = { ...fields, id: crypto.randomUUID(), amountKop: parseAmountKop(rawAmount) }
      return { ...previous, transactions: [...previous.transactions, entry] }
    })
  }

  function addObligation({ rawAmount, ...fields }) {
    return commit(previous => {
      const plan = { ...fields, id: crypto.randomUUID(), amountKop: parseAmountKop(rawAmount), paidTransactionId: null }
      return { ...previous, obligations: [...previous.obligations, plan] }
    })
  }

  function changeObligation(id, pay) {
    return commit((previous, actionDate) => {
      const plan = previous.obligations.find(item => item.id === id)
      if (!plan || plan.paidTransactionId !== null) throw new Error('Этот платёж уже обработан.')
      if (!pay) return { ...previous, obligations: previous.obligations.filter(item => item.id !== id) }

      const entry = {
        id: crypto.randomUUID(),
        type: 'expense',
        date: actionDate,
        amountKop: plan.amountKop,
        categoryId: plan.categoryId,
        comment: plan.title,
      }
      return {
        ...previous,
        transactions: [...previous.transactions, entry],
        obligations: previous.obligations.map(item => item.id === id
          ? { ...item, paidTransactionId: entry.id }
          : item),
      }
    })
  }

  function resetBudget(amount) {
    const error = commit((_, date) => newBudget(amount, date))
    if (error === null) {
      setBudgetVersion(version => version + 1)
      setType('expense')
      positions.current = {}
    }
    return error
  }

  function saveDate(date) {
    return commit((previous, actionDate) => {
      if (date <= actionDate) throw new RangeError('Выберите будущую дату поступления.')
      return { ...previous, nextIncomeDate: date }
    })
  }

  let content
  if (readError) {
    content = <p role="alert">Не удалось прочитать сохранённые данные. {readError}</p>
  } else {
    const categories = resolveCategories(builtInCategories, state.customCategories)
    const input = budgetInput(state, today)
    let budget
    let budgetError
    try {
      budget = calculateBudget(input)
    } catch (error) {
      budgetError = error.message
    }
    const available = budget?.status === 'available'
    content = <>
      <div hidden={active !== 'home'}>
        <div className="home-grid" key={budgetVersion}>
          <BudgetSummary budget={budget} budgetError={budgetError} balanceKop={input.balanceKop}
              nextIncomeDate={state.nextIncomeDate} onSaveDate={saveDate} onStartOperation={startOperation} />
          <div className="stack">
            <PurchaseForecast available={available} onForecast={price => forecastPurchase(input, parseAmountKop(price))} />
            <TransactionList entries={state.transactions} categories={categories} limit={3}
              onHistory={() => navigate('history')} />
          </div>
        </div>
        <BudgetManagement onReset={resetBudget} />
      </div>
      <div hidden={active !== 'operation'}>
        <TransactionForm key={budgetVersion} type={type} onTypeChange={setType} onAddTransaction={addTransaction} categories={categories} today={today} />
        <TransactionForm type={type} onTypeChange={setType} onAddTransaction={addTransaction} onAddCategory={addCategory} categories={categories} today={today} />
      </div>
      <div hidden={active !== 'plans'}>
        <Obligations key={budgetVersion} plans={state.obligations} transactions={state.transactions} categories={categories.expense} today={today}
          nextIncomeDate={available ? state.nextIncomeDate : null} onAdd={addObligation}
          onPay={id => changeObligation(id, true)} onCancel={id => changeObligation(id, false)} />
      </div>
      {active === 'stats' && <ExpenseChart rows={expenseRows(state.transactions, categories.expense, today)} month={currentMonth(today)} />}
      {active === 'history' && <TransactionList entries={state.transactions} categories={categories} />}
    </>
  }

  return <div className="shell">
    <Navigation active={active} onSelect={navigate} />
    <main>
      <header><span className="brand">plink<span>.</span></span><span>{displayDate(today)}</span><ThemeSwitcher /><PwaMenu /></header>
      <h1 ref={heading} tabIndex={-1}>{sections.find(section => section.id === active).title}</h1>
      {content}
    </main>
  </div>
}
