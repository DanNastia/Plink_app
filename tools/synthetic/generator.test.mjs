import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, rm } from 'node:fs/promises'
import { randomUUID, createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { categories } from '../../app/src/categories.js'
import { validateState, loadState, updateState } from '../../app/src/storage.js'

const repo = fileURLToPath(new URL('../../',import.meta.url))
const cli = join(repo,'tools/synthetic/generate.mjs')
const read = async path => JSON.parse(await readFile(path,'utf8'))

test('Поставка, эталоны, повторяемость и календарные границы', async t => {
  function generate(args = [], zone = 'UTC') {
    const dir = join(repo,'artifacts/synthetic','test-'+randomUUID())
    t.after(()=>rm(dir,{recursive:true,force:true}))
    execFileSync(process.execPath,[cli,'--out',dir,...args],{env:{...process.env,TZ:zone}})
    return dir
  }
  const first = generate()
  const second = generate([], 'Pacific/Honolulu')
  const manifest = await read(join(first,'manifest.json'))
  assert.equal(manifest.files.length,22)
  for (const {path,sha256} of [...manifest.files,{path:'manifest.json'}]) {
    const bytes = await readFile(join(first,path))
    assert.deepEqual(bytes,await readFile(join(second,path)))
    if (sha256) assert.equal(createHash('sha256').update(bytes).digest('hex'),sha256)
  }
  assert.throws(()=>execFileSync(process.execPath,[cli,'--out',first],{stdio:'pipe'}))
  const other = generate(['--seed','42'])
  assert.notDeepEqual(await read(join(first,'s01/state.json')),await read(join(other,'s01/state.json')))
  const limits = [[450,300],[400,200],[1200,600],[200,50],[0,0]]
  for (const date of ['2026-11-25','2027-01-01','2028-02-29','2026-04-30']) {
    const dir = generate(['--today',date])
    let incomes = 0, expenses = 0, plans = 0, custom = 0
    for (const [index,id] of manifest.profiles.entries()) {
      const state = await read(join(dir,id,'state.json'))
      const control = await read(join(dir,id,'expected.json'))
      validateState(state,categories)
      const map = new Map()
      const storage = { getItem:key=>map.get(key) ?? null,setItem:(key,value)=>map.set(key,value) }
      await updateState(()=>state,categories,storage,{ request:async (_,action)=>action() })
      assert.deepEqual(loadState(categories,storage),state)
      if (index < 5) {
        assert.equal(state.transactions.filter(t=>t.date.startsWith(date.slice(0,7))).length,15)
        assert.deepEqual([control.budget.dailyLimitKop,control.forecast.after.dailyLimitKop],
          limits[index].map(value=>value*100))
      } else {
        assert.deepEqual(state,{transactions:[],obligations:[],nextIncomeDate:null})
      }
      incomes += state.transactions.filter(t=>t.type==='income').length
      expenses += state.transactions.filter(t=>t.type==='expense').length
      plans += state.obligations.length
      custom += Object.values(state.customCategories ?? {}).flat().length
    }
    assert.deepEqual([incomes,expenses,plans,custom],[15,85,20,4])
  }
  for (const args of [['--today','2026-02-29'],['--seed','4294967296'],['--seed','1','--seed','2'],['--out',repo]]) {
    assert.throws(()=>execFileSync(process.execPath,[cli,...args],{stdio:'pipe'}))
  }
})
