import test from 'node:test'
import assert from 'node:assert/strict'
import { trace, suggestInputs } from '../src/utils/trace.js'
import { examples } from '../src/utils/examples.js'

const result = (code,input) => trace(code,input).at(-1).result
test('all built-in examples compute their own result', () => {
  assert.deepEqual(examples.map(e => result(e.code,e.input)), [4,[9,1,5,8,3],6,16])
})
test('binary search covers missing targets, empty arrays and integer division', () => {
  const {code,input} = examples[0]
  assert.equal(result(code,'{"nums":[],"target":1}'),-1)
  assert.equal(result(code,'{"nums":[1,3,6,7],"target":4}'),-1)
  const frames=trace(code,input)
  assert.ok(frames.some(f=>f.text.includes('11 < 16 is true') && f.at===6))
  assert.ok(frames.some(f=>f.reads.some(([k,i])=>k==='nums' && i===3)))
  assert.equal(result('int x = -5 / 2; return x;'),-2)
  assert.equal(result('let x = -5 / 2; return x;'),-2.5)
})
test('array mutations leave earlier frames intact and preserve aliases', () => {
  const frames = trace('let a=[3,1]; const b=a; b[0]+=5; return a;')
  assert.deepEqual(frames[0].vars.a,[3,1])
  assert.deepEqual(frames[2].vars.a,[8,1])
  assert.equal(frames[2].index,0)
  assert.deepEqual(frames.at(-1).result,[8,1])
})
test('classic loops respect continue, break, local scope and output', () => {
  const frames=trace('int s=0; for(int i=0;i<10;i++){if(i==2)continue; if(i==5)break; s+=i;} System.out.println(s); return s;')
  assert.equal(frames.at(-1).result,8)
  assert.deepEqual(frames.at(-1).output,['8'])
  assert.equal(frames.at(-1).vars.i,undefined)
})
test('Java wrappers, input suggestions and output', () => {
  const code='class Solution {\n public int find(int[] a,int target){ for(int v:a) if(v==target)return v; return -1; } }'
  assert.equal(result(code,suggestInputs(code)),7)
  assert.equal(trace(code,suggestInputs(code))[0].at,2)
  assert.deepEqual(trace('public class Main { public static void main(String[] args) { int[] a = new int[2]; a[1]=8; System.out.println(a[1]); } }').at(-1).output,['8'])
})
test('short circuit and nested calculations', () => {
  assert.equal(result('let a=[]; if(a.length>0 && a[0]>1) return 0; return 2+3*4;'),14)
  assert.equal(result('let x=0; for(let i=0;i<3;i++) for(let j=0;j<2;j++) x++; return x;'),6)
})
test('invalid code and inputs are explained and bounded', () => {
  assert.throws(()=>trace('while(true) {}'),/limit/)
  assert.throws(()=>trace('let a=[1];\nreturn a[1];'),/Line 2/)
  assert.throws(()=>trace('let x=1/0;'),/zero/)
  assert.throws(()=>trace('let x=new int[9999999];'),/100/)
  assert.throws(()=>trace('function f(x){ return x; }'),/inputs by name/)
  assert.throws(()=>trace('function f(x){ return x; }','{"x":{}}'),/flat arrays/)
  assert.throws(()=>trace('const x=1; x++;'),/constant/)
  assert.throws(()=>trace('if(true){'),/brace/)
  assert.throws(()=>trace('return 3;', '{bad'),/JSON/)
})
test('unsupported calls cannot access host functions or objects',()=>{
  for(const text of ['fetch(1);','return globalThis.location;', 'return eval(2);','return Math.constructor(1);','document.write(2);','return constructor;']) {
    assert.throws(()=>trace(text))
  }
})
