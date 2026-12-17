import test from 'node:test'
import assert from 'node:assert/strict'
import { trace } from '../src/utils/trace.js'
import { examples } from '../src/utils/examples.js'
import { explain, findSearch, formula } from '../src/utils/explain.js'

test('the visual graph follows the actual comparison and its two destinations',()=>{
  const {code,input}=examples[0]
  const frames=trace(code,input)
  assert.equal(findSearch(frames),'nums')
  const left=frames.findIndex(f=>f.flow.yes==='Set left' && f.flow.pass)
  const right=frames.findIndex(f=>f.flow.no==='Set right' && !f.flow.pass)
  assert.equal(formula(frames[left].flow),'11 < 16')
  assert.deepEqual(frames[left].flow.lines,[7,9])
  assert.match(explain(frames,left,'nums')[0],/right side/)
  assert.match(explain(frames,right,'nums')[0],/left side/)
  assert.deepEqual(frames.filter(f=>f.action==='Loop').map(f=>f.laps[0].n),[1,2,3])
  assert.match(explain(frames,frames.length-1,'nums')[0],/index 4/)
})
test('pasted code carries the array cursor through the entire loop pass',()=>{
  const frames=trace('function addPositive(a){ let sum=0; for(const n of a){ if(n>0) sum+=n; } return sum; }','{"a":[2,-1,9]}')
  const skip=frames.find(f=>f.action==='Branch' && !f.flow.pass)
  assert.equal(skip.laps[0].index,1)
  assert.equal(skip.laps[0].array,'a')
  assert.equal(skip.flow.no,'Skip block')
  assert.equal(formula(skip.flow),'-1 > 0')
  const last=frames.filter(f=>f.changed==='sum').at(-1)
  assert.equal(formula(last.flow),'2 + 9')
  assert.equal(last.flow.after,11)
  assert.equal(last.laps[0].index,2)
  assert.deepEqual(frames.at(-1).laps,[])
})
test('copy animation snapshots the source and the overwritten value',()=>{
  const frames=trace(examples[1].code,examples[1].input)
  const copy=frames.find(f=>f.index===0)
  assert.equal(copy.flow.before,3)
  assert.equal(copy.flow.after,9)
  assert.equal(copy.flow.sources[0].name,'nums[4]')
  assert.deepEqual(frames[0].flow.sources[0].value,[3,8,5,1,9])
  assert.deepEqual(frames.at(-1).flow.after,[9,1,5,8,3])
})
test('short-circuit graphs omit the skipped read and nested loops preserve their counters',()=>{
  const frames=trace('let a=[]; if(a.length>0 && a[0]>1)return 0; for(let i=0;i<2;i++)for(let j=0;j<2;j++)console.log(i+j);')
  const check=frames.find(f=>f.action==='Branch')
  assert.equal(check.flow.skipped,true)
  assert.equal(check.flow.sources.length,1)
  assert.deepEqual(check.reads,[])
  assert.deepEqual(frames.filter(f=>f.action==='Print').map(f=>f.laps.map(x=>x.n)),[[1,1],[1,2],[2,1],[2,2]])
})
test('all sample steps have a headline and an explanation, and unrelated code has no search advice',()=>{
  for(const sample of examples){
    const frames=trace(sample.code,sample.input)
    const search=findSearch(frames)
    for(let i=0;i<frames.length;i++){
      const [title,detail]=explain(frames,i,search)
      assert.ok(title && detail)
      assert.doesNotMatch(title+detail,/undefined|NaN/)
    }
    if(sample!==examples[0]) assert.equal(search,null)
  }
})
