// Explanations are derived from the executed trace, including pasted code.
export const ops = { '==':'=', '===':'=', '!=':'≠', '!==':'≠', '<=':'≤', '>=':'≥', '*':'×', '/':'÷', '-':'−', '&&':'AND', '||':'OR', '!':'NOT' }
export function compact(v) {
  if(Array.isArray(v)) return v.length<=3?'['+v.join(', ')+']':v.length+' items'
  if(typeof v==='number' && String(v).length>12) return v.toPrecision(5)
  return String(v)
}
export function formula(flow) {
  const {op,sources=[]}=flow
  const values=sources.map(x=>compact(x.value))
  if (op==='input') return 'Start'
  if (op==='copy') return values[0]
  if (['min','max','abs','ceil','floor','trunc'].includes(op)) return op+'('+values.join(', ')+')'
  if (flow.skipped) return values[0]+' '+ops[op]+' …'
  const symbol=ops[op]||op
  return values.length===1 ? symbol+' '+values[0] : values.join(' '+symbol+' ')
}

export function findSearch(frames) {
  const candidate=frames.find(f=>f.action==='Branch' && f.reads.length===1 &&
    f.flow.sources?.[1]?.name==='target' && f.vars.mid===f.reads[0][1] &&
    Number.isInteger(f.vars.left) && Number.isInteger(f.vars.right))
  if(!candidate || !frames.some(f=>f.action==='Loop' && f.flow.op==='<=' &&
     f.flow.sources[0].name==='left' && f.flow.sources[1].name==='right')) return null
  const name=candidate.reads[0][0], a=candidate.vars[name]
  if(!a || !a.every((v,i)=>typeof v==='number' && (!i || v>=a[i-1])) ||
      frames.some(f=>f.changed===name && Number.isInteger(f.index))) return null
  return name
}

export function explain(frames,pos,search) {
  const f=frames[pos], next=frames[pos+1], prev=frames[pos-1]
  const {vars:v,action,flow:g}=f
  const [a,b]=g.sources||[]
  const eq=formula(g)
  const route=next ? 'Line '+next.at+' runs next.' : ''
  if(search && v[search]) {
    const list=v[search], count=v.right-v.left+1
    if(action==='Input') return ['Find '+v.target+' in the sorted array','Compare the middle value with the target to decide which half to keep.']
    if(action==='Loop' && g.pass) return [count===1?'One possible index remains':count+' positions are still in play',
      'The search runs from index '+v.left+' through '+v.right+'. '+(count===1?'Check this last value before giving up.':'Find the midpoint of this range.')]
    if(f.changed==='mid') return ['Check index '+v.mid,'Halfway between '+v.left+' and '+v.right+', rounded down, is '+v.mid+'. The value stored there is '+list[v.mid]+'.']
    if(action==='Branch' && f.reads[0]?.[0]===search && a && b && b.name==='target') {
      if(['==','==='].includes(g.op)) return g.pass ?
        ['Found '+v.target+' at index '+v.mid,'The values match. '+(next?.action==='Return'?'Return the index, which is '+v.mid+'.':route)] :
        [a.value+' is not '+v.target,'The middle value is '+(a.value<b.value?'smaller':'larger')+' than the target. The next comparison decides which side to keep.']
      if(g.op==='<' && next?.changed==='left' && next.vars.left===v.mid+1 && a.value<b.value)
        return ['Keep the right side',a.value+' is below '+v.target+', so discard everything through index '+v.mid+'. The new left boundary is '+next.vars.left+'.']
      if(g.op==='<' && next?.changed==='right' && next.vars.right===v.mid-1 && a.value>b.value)
        return ['Keep the left side',a.value+' is above '+v.target+', so discard index '+v.mid+' and everything after it. The new right boundary is '+next.vars.right+'.']
    }
    if(['left','right'].includes(f.changed) && g.before!==undefined)
      return ['Move the '+f.changed+' boundary to '+g.after,count>0?
        'The dimmed positions are outside the new range. '+(count===1?'Only index '+v.left+' remains.':'Search indices '+v.left+' through '+v.right+' next.'):'The boundaries crossed. No positions remain.']
    if(action==='Return' && f.result===-1) return ['No match found','The range is empty. Returning −1 signals that the array does not contain '+v.target+'.']
    if(action==='Return' && list[f.result]===v.target) return ['The answer is index '+f.result,search+'['+f.result+'] holds '+v.target+'. The search checked '+frames.slice(0,pos+1).filter(x=>x.changed==='mid').length+' midpoint positions.']
  }
  if(action==='Input') return ['Start with the inputs',g.sources.map(s=>s.name+' holds '+compact(s.value)).join('. ')+'. '+route]
  if(action==='Branch' || action==='Loop') {
    const loop=action==='Loop'
    const title=loop ? g.pass?'Begin pass '+f.laps.at(-1).n:'Exit the loop' : g.pass?'Take the true branch':g.no==='Skip block'?'Skip the if block':'Take the else branch'
    const reason=g.skipped?'The first value already decides the test. The other side is never read.':
      f.changed && f.reads.length ? 'Read '+f.reads.at(-1)[0]+'['+f.reads.at(-1)[1]+'] into '+f.changed+', giving '+v[f.changed]+'.':
      eq+' evaluates to '+g.pass+'.'
    return [title, reason+' '+route]
  }
  if(action==='Return' || action==='Print') {
    const result=Array.isArray(g.after)?JSON.stringify(g.after):compact(g.after)
    return [action==='Return'?'Return '+result:'Print '+result,
      (a && a.name!=='Number' ? (g.op==='copy'?a.name:eq)+' gives '+compact(g.after)+'. ':'')+
      (action==='Return'?'The function stops here.':'This value is added to the console. '+route)]
  }
  if(g.sink) {
    const after=compact(g.after)
    if(g.op==='copy' && Number.isInteger(f.index))
      return ['Write '+after+' into '+g.sink,'Copy '+a.name+' into position '+f.index+', replacing '+compact(g.before)+'. '+route]
    if(g.op==='copy' && f.reads.length) return ['Save '+after+' in '+g.sink,'Read '+a.name+'. '+(next?.changed===f.reads.at(-1)[0] && next.index===f.reads.at(-1)[1]?'This keeps a copy before the original slot is overwritten.':route)]
    const title=g.before===undefined?'Set '+g.sink+' to '+after:
      g.before===g.after?g.sink+' stays at '+after:g.sink+' changes from '+compact(g.before)+' to '+after
    if(g.op==='copy') return [title,Array.isArray(g.after)?'The array has '+g.after.length+' slots. Indexing starts at zero.':(a.name==='Number'?'Use '+after+' as the starting value.':'Read '+a.name+' and store its value in '+g.sink+'.')+' '+route]
    if(g.op==='max'||g.op==='min') return [title,'Compare '+g.sources.map(s=>s.name+' ('+compact(s.value)+')').join(' and ')+'. Keep the '+(g.op==='max'?'largest':'smallest')+' value, '+after+'.']
    const verb={'+':'Add','-':'Subtract','*':'Multiply','/':'Divide','%':'Take the remainder of'}[g.op]
    const how=verb && b ? g.op==='-'?'Subtract '+compact(b.value)+' from '+compact(a.value):
      verb+' '+compact(a.value)+({'+':' and ','*':' by ','/':' by ','%':' divided by '}[g.op])+compact(b.value):'Evaluate '+eq
    return [title,how+' to get '+after+'. '+(next?.action==='Loop'?'Now check the loop again.':route)]
  }
  return [f.text,prev && action==='Done'?'All statements have run. You can rewind to inspect any step.':route]
}
