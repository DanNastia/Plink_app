import assert from 'node:assert/strict'
import { parseArgs } from 'node:util'
import { mkdir, lstat, mkdtemp, writeFile, rename, unlink, open, rm, realpath } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve, basename } from 'node:path'
import { createHash } from 'node:crypto'
import { build } from './build-state.mjs'
import { profiles, edges } from './scenarios.mjs'
import { expected } from './expected.mjs'
import { categories, resolveCategories } from '../../app/src/categories.js'
import { validateState } from '../../app/src/storage.js'
import { calculateBudget, forecastPurchase } from '../../app/src/budget-rules.js'
import { calculateBalanceKop } from '../../app/src/finance.js'
import { expenseRows } from '../../app/src/components/budgetView.js'

async function generate() {
  const { values, tokens } = parseArgs({ options: {
    seed: {type:'string', default:'3822'}, today: {type:'string', default:'2026-11-25'}, out: {type:'string'},
  }, tokens:true })
  assert.equal(new Set(tokens.map(t => t.name)).size,tokens.length,'Повторный аргумент')
  const seed = Number(values.seed), today = values.today
  assert.ok(/^\d+$/.test(values.seed) && seed <= 0xffffffff,'Seed должен быть целым от 0 до 4294967295')
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(today) && Number.isFinite(Date.parse(today)) &&
    new Date(today).toISOString().slice(0,10) === today,'Нужна календарная дата YYYY-MM-DD')
  const repo = fileURLToPath(new URL('../../',import.meta.url))
  const base = join(repo,'artifacts/synthetic')
  const root = resolve(values.out ?? join(base,'course-v1'))
  assert.ok(dirname(root) === base && /^[a-zA-Z0-9_-]+$/.test(basename(root)),
    'Укажите новый каталог artifacts/synthetic/<имя> с буквами ASCII, цифрами, дефисом или подчёркиванием')
  const files = new Map(), hashes = {}
  function put(path,data) {
    const bytes = JSON.stringify(data,null,2)+'\n'
    files.set(path,bytes)
    hashes[path] = createHash('sha256').update(bytes).digest('hex')
  }
  const ids = new Set()
  for (const profile of profiles) {
    const state = build(profile,seed,today)
    validateState(state,categories)
    for (const {id} of [...state.transactions,...state.obligations]) {
      assert.ok(!ids.has(id),'Повторный идентификатор: '+id)
      ids.add(id)
    }
    const control = expected(profile)
    const balanceKop = calculateBalanceKop(state.transactions)
    assert.equal(balanceKop,control.balanceKop)
    const input = {...state,balanceKop,today}
    assert.deepEqual(calculateBudget(input),control.budget)
    if (control.purchaseKop) assert.deepEqual(forecastPurchase(input,control.purchaseKop),control.forecast)
    const catalog = resolveCategories(categories,state.customCategories).expense
    const rows = expenseRows(state.transactions,catalog,today)
    assert.equal(rows.length,Object.keys(control.monthExpenses).length)
    for (const [id,amount] of Object.entries(control.monthExpenses)) {
      const row = rows.find(row => row.title === new Map(catalog).get(id))
      assert.equal(row.amountKop,amount)
      assert.ok(Math.abs(row.percent - 100*amount/control.monthTotalKop)<1e-9)
    }
    assert.ok(state.transactions.every(t => t.date <= today))
    const path = profile.id+'/state.json'
    put(path,state)
    put(profile.id+'/expected.json',{scenarioId:profile.id,today,...control,
      monthExpenses:Object.entries(control.monthExpenses)})
  }
  for (const [id,input,action,result] of edges(today)) {
    const path = 'edges/'+id+'.json'
    if (id === 'e09') assert.throws(()=>validateState(input,categories),TypeError)
    else if (id !== 'e10') validateState(input,categories)
    put(path,{id,today,input,action,expected:result})
  }
  put('manifest.json',{synthetic:true,designVersion:1,seed,today,profiles:profiles.map(p=>p.id),
    files:Object.entries(hashes).map(([path,sha256])=>({path,sha256}))})
  for (const directory of [dirname(base),base]) {
    await mkdir(directory).catch(error=>{ if (error.code !== 'EEXIST') throw error })
    assert.equal(await realpath(directory),directory,'Символьная ссылка в пути вывода')
  }
  const lock = root+'.lock'
  const handle = await open(lock,'wx')
  let temp
  try {
    try {
      await lstat(root)
      throw Error('Каталог результата уже существует')
    } catch (error) { if (error.code !== 'ENOENT') throw error }
    temp = await mkdtemp(root+'.tmp-')
    for (const [path,bytes] of files) {
      const dest = join(temp,path)
      await mkdir(dirname(dest),{recursive:true})
      await writeFile(dest,bytes,{flag:'wx'})
    }
    await rename(temp,root)
    temp = undefined
  } finally {
    try { if (temp) await rm(temp,{recursive:true,force:true}) }
    finally { await handle.close(); await unlink(lock) }
  }
  console.log('Готовы 6 бюджетов и 10 граничных сценариев:',root)
}
generate().catch(error => { console.error(error.message); process.exitCode = 1 })
