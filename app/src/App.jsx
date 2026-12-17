import CoinMascot from './components/CoinMascot'
import WelcomeScreen from './components/WelcomeScreen'
import BudgetManagement from './components/BudgetManagement'
import { newBudget } from './components/newBudget.js'
import PwaGuide from './components/PwaGuide'
import Navigation from './components/Navigation'
import { sections } from './components/sections'
import ThemeSwitcher from "./components/ThemeSwitcher"
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { calculateBalanceKop, parseAmountKop } from './finance.js'
import { calculateBudget, forecastPurchase } from './budget-rules.js'
import { categories as builtInCategories, categoryNameKey, resolveCategories } from './categories.js'
import { loadBudgetSession, updateState, STORAGE_KEY } from './storage.js'
import { currentMonth, displayDate, expenseRows, localDate } from './components/budgetView.js'
import BudgetSummary from './components/BudgetSummary'
import TransactionForm from './components/TransactionForm'
import Obligations from './components/Obligations'
import PurchaseForecast from './components/PurchaseForecast'
import ExpenseChart from './components/ExpenseChart'
import TransactionList from './components/TransactionList'
import './App.css'

const operationMessages = {
  expense: 'На что сегодня ушли деньги? Давай запишем!',
  income: 'Сколько сегодня поступило? Давай учтём!',
  plan: 'Что нам предстоит оплатить? Давай запланируем!',
}

const welcomeKey = 'plink.welcomeSeen.v1'

function readWelcomeSeen() {
  try {
    return window.localStorage.getItem(welcomeKey) === '1'
  } catch {
    return false
  }
}

function readInitialState() {
  try {
    return { ...loadBudgetSession(builtInCategories), readError: null }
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
  const [{ state, saved, readError }, setSession] = useState(readInitialState)
  const [welcomeSeen, setWelcomeSeen] = useState(readWelcomeSeen)
  const showWelcome = Boolean(state && !saved && !readError && !welcomeSeen)
  const [draftBudgetId, setDraftBudgetId] = useState(state?.budgetId)
  const writing = useRef(false)
  const [pending, setPending] = useState(false)
  useEffect(() => {
    function refresh() {
      const latest = readInitialState()
      setSession(previous => latest.readError ? { ...previous, readError: latest.readError } : latest)
    }
    function onStorage(event) {
      if (event.storageArea === window.localStorage && (event.key === STORAGE_KEY || event.key === null)) refresh()
    }
    window.addEventListener('storage', onStorage)
    refresh()
    return () => window.removeEventListener('storage', onStorage)
  }, [])
  const today = useToday()

  const [active, setActive] = useState('home')
  const [type, setType] = useState('expense')
  const [budgetVersion, setBudgetVersion] = useState(0)
  const heading = useRef(null)
  const historyHeading = useRef(null)
  const activeSection = sections.find(section => section.views.some(view => view.id === active))
  const lastView = useRef({})
  const positions = useRef({})
  const navigating = useRef(false)

  function navigate(id, destination = 'heading') {
    if (active === id) return
    lastView.current[activeSection.id] = active
    positions.current[active] = window.scrollY
    navigating.current = destination
    setActive(id)
  }

  useLayoutEffect(() => {
    if (navigating.current) {
      if (navigating.current === 'history' && historyHeading.current) {
        historyHeading.current.focus({ preventScroll: true })
        historyHeading.current.scrollIntoView({ block: 'start' })
      } else {
        heading.current.focus({ preventScroll: true })
        window.scrollTo(0, active === 'stats' ? 0 : positions.current[active] ?? 0)
      }
      navigating.current = false
    }
  }, [active, showWelcome])

  async function commit(change, reset = false) {
    if (writing.current) return 'Дождитесь завершения сохранения.'
    writing.current = true
    setPending(true)
    try {
      const next = await updateState(previous => {
        if (previous.budgetId !== draftBudgetId) {
          throw new Error('В другой вкладке начат новый бюджет. Проверьте черновик перед повтором.')
        }
        const date = localDate()
        const candidate = change(previous, date)
        calculateBudget(budgetInput(candidate, date))
        return candidate
      }, builtInCategories)
      setSession({ state: next, saved: true, readError: null })
      if (reset) setDraftBudgetId(next.budgetId)
      return null
    } catch (error) {
      return error.message
    } finally {
      writing.current = false
      setPending(false)
    }
  }

  async function addCategory(type, rawName) {
    const name = rawName.trim()
    if (!name) return { error: 'Введите название категории.' }
    let id
    const error = await commit(previous => {
      const custom = previous.customCategories ?? { income: [], expense: [] }
      const list = resolveCategories(builtInCategories, custom)[type]
      const existing = list.find(([, title]) => categoryNameKey(title) === categoryNameKey(name))
      if (existing) {
        id = existing[0]
        return previous
      }
      id = 'custom-' + crypto.randomUUID()
      return { ...previous, customCategories: { ...custom, [type]: [...custom[type], [id, name]] } }
    })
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

  async function resetBudget(amount) {
    const error = await commit((_, date) => ({ ...newBudget(amount, date), budgetId: crypto.randomUUID() }), true)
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

  if (showWelcome) return <WelcomeScreen onStart={() => {
    try {
      window.localStorage.setItem(welcomeKey, '1')
    } catch {
      // При отказе записи отметка продолжает действовать в текущем сеансе.
    }
    navigating.current = 'heading'
    setWelcomeSeen(true)
  }} />

  let content
  if (!state) {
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
        <div className="home-greeting">
          <h2>Привет!</h2>
          <p>Спланируем твой день?</p>
        </div>
        <div className="home-grid" key={budgetVersion}>
          <BudgetSummary budget={budget} budgetError={budgetError} balanceKop={input.balanceKop}
              nextIncomeDate={state.nextIncomeDate} onSaveDate={saveDate} onOpenOperation={() => navigate('operation')} />
          <div className="stack">
            <PurchaseForecast available={available} onForecast={price => forecastPurchase(input, parseAmountKop(price))} />
            <TransactionList entries={state.transactions} categories={categories} limit={3}
              onHistory={() => navigate('stats', 'history')} />
          </div>
        </div>
      </div>
      <div className="operations-panel" hidden={active !== 'operation'}>
        <div className="operation-row">
          <TransactionForm key={budgetVersion} mode={type} onModeChange={setType} categories={categories} today={today}
            onAddCategory={addCategory} onAddTransaction={addTransaction} onAddObligation={addObligation} />
          <div className="operation-guide">
            <div className="operation-speech" aria-live="polite">
              {Object.entries(operationMessages).map(([mode, message]) =>
                <span key={mode} aria-hidden={mode !== type}>{message}</span>
              )}
            </div>
            <CoinMascot mood="happy" size={240} className="operation-coin" />
          </div>
        </div>
        <Obligations key={'plans-' + budgetVersion} plans={state.obligations} transactions={state.transactions} categories={categories.expense} today={today}
          nextIncomeDate={available ? state.nextIncomeDate : null}
          onPay={id => changeObligation(id, true)} onCancel={id => changeObligation(id, false)} />
        <BudgetManagement onReset={resetBudget} />
      </div>
      {active === 'stats' && <div className="analytics-grid">
        <ExpenseChart rows={expenseRows(state.transactions, categories.expense, today)} month={currentMonth(today)} />
        <TransactionList entries={state.transactions} categories={categories} headingRef={historyHeading} />
      </div>}
    </>
  }

  return <div className="shell">
    <Navigation active={activeSection.id} onSelect={section => {
      if (section.id !== activeSection.id) navigate(lastView.current[section.id] ?? section.views[0].id)
    }} />
    <main inert={pending} aria-busy={pending}>
      <header><div className="brand-group"><span className="brand">plink<span>.</span></span><small>не дай своей монетке убежать</small></div><span>{displayDate(today)}</span><ThemeSwitcher /><PwaGuide /></header>
      <h1 ref={heading} tabIndex={-1}>{activeSection.label}</h1>
      {state && activeSection.views.length > 1 && <div className="view-switch" role="group" aria-label={activeSection.label}>
        {activeSection.views.map(view => <button key={view.id} type="button" className="secondary"
          aria-pressed={view.id === active} onClick={() => navigate(view.id)}>{view.label}</button>)}
      </div>}
      {state && readError && <p role="alert">{readError}</p>}
      {state && state.budgetId !== draftBudgetId && <div role="alert">
        В другой вкладке начат новый бюджет. Проверьте черновики перед сохранением.
        <button onClick={() => setDraftBudgetId(state.budgetId)}>Продолжить с новым бюджетом</button>
      </div>}
      {content}
    </main>
  </div>
}
