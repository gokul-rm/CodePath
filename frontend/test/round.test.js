import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { makeRound } from '../src/utils/round.js'

const bank=JSON.parse(readFileSync(new URL('../../backend/src/main/resources/questions.json',import.meta.url)))
const all=Object.values(bank).flat()
test('50 unique scenarios with 4 distinct options, reasoning and a follow-up',()=>{
  assert.equal(new Set(all.map(q=>q.prompt)).size,50)
  for (const q of all) {
    assert.equal(new Set(q.options).size,4)
    assert.ok(q.options[q.answer])
    assert.ok(q.explanation.length>60)
    assert.ok(q.followUp.endsWith('?'))
  }
})
test('10 mixed rounds cover all topics without repeats and keep answers aligned',()=>{
  const seen=new Set()
  for(let n=0;n<10;n++){
    const round=makeRound(bank,'Mock',n)
    assert.equal(new Set(round.map(q=>q.topic)).size,5)
    for (const q of round) {
      const original=bank[q.topic].find(x=>x.prompt===q.prompt)
      assert.equal(q.options[q.answer],original.options[original.answer])
      seen.add(q.prompt)
    }
  }
  assert.equal(seen.size,50)
})
test('two consecutive topic rounds have no overlap',()=>{
  for(const k of Object.keys(bank)) {
    const pair=[...makeRound(bank,k,3),...makeRound(bank,k,4)]
    assert.equal(new Set(pair.map(q=>q.prompt)).size,10)
  }
})
