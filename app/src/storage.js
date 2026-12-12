import { calculateBalanceKop } from './finance.js'

import { resolveCategories } from './categories.js'

export const STORAGE_KEY = 'plink.v1'

export function createInitialState() {
  return { transactions: [], obligations: [], nextIncomeDate: null }
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0
}

function validateDate(value, field) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new TypeError(`${field} должна иметь формат YYYY-MM-DD.`)
  }
  const midnight = Date.parse(value + 'T00:00:00Z')
  if (!Number.isFinite(midnight) || new Date(midnight).toISOString().slice(0, 10) !== value) {
    throw new RangeError(`${field} не существует в календаре.`)
  }
}

function checkId(id, seenIds, kind) {
  if (!isNonEmptyString(id)) throw new TypeError(`У ${kind} отсутствует идентификатор.`)
  if (seenIds.has(id)) throw new TypeError(`Повторяется идентификатор ${kind}: ${id}.`)
}

export function validateState(state, categories) {
  if (!isObject(state) || !Array.isArray(state.transactions) || !Array.isArray(state.obligations)) {
    throw new TypeError('Ожидается объект со списками операций и обязательств.')
  }
  if (!Array.isArray(categories?.income) || !Array.isArray(categories?.expense)) {
    throw new TypeError('Передайте справочник категорий доходов и расходов.')
  }
  if (state.budgetId !== undefined && !isNonEmptyString(state.budgetId)) {
    throw new TypeError('Некорректный идентификатор бюджета.')
  }
  const resolved = resolveCategories(categories, state.customCategories)
  const incomeCategories = new Set(resolved.income.map(([id]) => id))
  const expenseCategories = new Set(resolved.expense.map(([id]) => id))
  if (state.nextIncomeDate !== null) validateDate(state.nextIncomeDate, 'Дата поступления')

  const transactionsById = new Map()
  for (const transaction of state.transactions) {
    if (!isObject(transaction)) throw new TypeError('Операция должна быть объектом.')
    const { id, type, date, categoryId, comment } = transaction
    checkId(id, transactionsById, 'операции')
    if (type !== 'income' && type !== 'expense') throw new TypeError('Неизвестный тип операции.')
    const allowedCategories = type === 'income' ? incomeCategories : expenseCategories
    if (!isNonEmptyString(categoryId) || !allowedCategories.has(categoryId)) {
      throw new TypeError(`Недопустимая категория операции ${id}.`)
    }
    if (typeof comment !== 'string') throw new TypeError(`Комментарий операции ${id} должен быть строкой.`)
    validateDate(date, 'Дата операции')
    transactionsById.set(id, transaction)
  }
  // Финансовый модуль проверяет суммы каждой операции и переполнение итогов.
  calculateBalanceKop(state.transactions)

  const obligationIds = new Set()
  const usedPayments = new Set()
  for (const obligation of state.obligations) {
    if (!isObject(obligation)) throw new TypeError('Обязательство должно быть объектом.')
    const { id, title, categoryId, dueDate, amountKop, paidTransactionId } = obligation
    checkId(id, obligationIds, 'обязательства')
    obligationIds.add(id)
    if (!isNonEmptyString(title)) throw new TypeError(`У обязательства ${id} отсутствует название.`)
    if (!isNonEmptyString(categoryId) || !expenseCategories.has(categoryId)) {
      throw new TypeError(`Недопустимая категория обязательства ${id}.`)
    }
    if (!Number.isSafeInteger(amountKop) || amountKop <= 0) {
      throw new RangeError(`Сумма обязательства ${id} должна быть положительным безопасным целым в копейках.`)
    }
    validateDate(dueDate, 'Дата оплаты')
    if (paidTransactionId === null) continue

    const payment = transactionsById.get(paidTransactionId)
    if (payment?.type !== 'expense' || payment.amountKop !== amountKop || payment.categoryId !== categoryId) {
      throw new TypeError(`Оплата обязательства ${id} должна ссылаться на расход с той же суммой и категорией.`)
    }
    if (usedPayments.has(paidTransactionId)) {
      throw new TypeError(`Операция ${paidTransactionId} уже связана с другим обязательством.`)
    }
    usedPayments.add(paidTransactionId)
  }
}

function storageError(code, message, cause) {
  return Object.assign(new Error(`${message} ${cause?.message ?? String(cause)}`, { cause }), { code })
}

function readExisting(categories, storage) {
  let raw
  try {
    storage ??= globalThis.localStorage
    raw = storage.getItem(STORAGE_KEY)
  } catch (cause) {
    throw storageError('read_failed', 'Не удалось прочитать данные Plink.', cause)
  }
  if (raw === null) return { storage, raw, saved: false, state: createInitialState() }

  try {
    const state = JSON.parse(raw)
    validateState(state, categories)
    return { storage, raw, saved: true, state }
  } catch (cause) {
    throw storageError('invalid_saved_state', 'Сохранение Plink повреждено.', cause)
  }
}

export function loadBudgetSession(categories, storage) {
  const { state, saved } = readExisting(categories, storage)
  return { state, saved }
}

export function loadState(categories, storage) {
  return readExisting(categories, storage).state
}

// A Web Lock orders callbacks, but another renderer may still see old Web Storage.
function openChecksums() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('plink.checksums', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('budgets')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
  })
}

function checksumTransaction(db, mode, action) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('budgets', mode)
    const request = action(transaction.objectStore('budgets'))
    transaction.onabort = () => reject(transaction.error)
    transaction.oncomplete = () => resolve(request.result)
  })
}

async function checksum(raw) {
  const bytes = new TextEncoder().encode(raw)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
}

async function currentSnapshot(categories, existing, expected) {
  if (expected === undefined) return existing
  // Yield through digest(), then re-read only on mismatch. Never apply a stale command.
  let remainingReads = 32
  while (await checksum(existing.raw) !== expected) {
    if (remainingReads-- === 0) {
      throw new Error('Бюджет не синхронизирован. Запись отменена. Проверьте данные в других вкладках.')
    }
    existing = readExisting(categories, existing.storage)
  }
  return existing
}

async function persist(existing, next, db, expected, categories) {
  try {
    const serialized = JSON.stringify(next)
    const persisted = JSON.parse(serialized)
    validateState(persisted, categories)
    // Commit the guard first: a failed IndexedDB transaction must never publish a budget.
    if (db) {
      const digest = await checksum(serialized)
      await checksumTransaction(db, 'readwrite', store => store.put(digest, STORAGE_KEY))
    }
    try {
      existing.storage.setItem(STORAGE_KEY, serialized)
    } catch (cause) {
      if (db) {
        await checksumTransaction(db, 'readwrite', store => expected === undefined
          ? store.delete(STORAGE_KEY) : store.put(expected, STORAGE_KEY))
      }
      throw cause
    }
    return persisted
  } catch (cause) {
    throw storageError('write_failed', 'Не удалось сохранить данные Plink.', cause)
  }
}

export async function updateState(change, categories, storage, locks = globalThis.navigator?.locks) {
  if (!locks?.request) {
    throw new Error('Безопасная запись недоступна. Откройте Plink по HTTPS в браузере с поддержкой Web Locks.')
  }
  return locks.request(STORAGE_KEY, async () => {
    const initial = readExisting(categories, storage)
    let db, expected
    try {
      if (storage == null || (typeof Storage !== 'undefined' && storage instanceof Storage)) {
        try {
          db = await openChecksums()
          expected = await checksumTransaction(db, 'readonly', store => store.get(STORAGE_KEY))
        } catch (cause) {
          throw storageError('read_failed', 'Не удалось проверить актуальность бюджета.', cause)
        }
      }
      const existing = await currentSnapshot(categories, initial, expected)
      const next = change(existing.state)
      validateState(next, categories)
      return await persist(existing, next, db, expected, categories)
    } finally {
      db?.close()
    }
  })
}
