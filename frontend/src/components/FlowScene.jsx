import React, { useEffect, useRef } from 'react'
import { GitBranch, CornerDownRight, Check, Repeat2 } from 'lucide-react'
import { compact, formula, explain, ops } from '../utils/explain.js'

function Wires({ two, selected, outgoing=false }) {
  const paths=two ? (outgoing ?
    ['M0 50 C48 50 40 24 96 24','M0 50 C48 50 40 76 96 76']:
    ['M0 24 C52 24 56 50 96 50','M0 76 C52 76 56 50 96 50']) : ['M0 50 H96']
  return <svg className={'flowWire '+(outgoing?'out':'')} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    {paths.map((path,i)=>{
      const on=selected===undefined||selected===i
      const y=outgoing&&two?(i?76:24):50
      return <g key={i} className={on?'liveWire':'deadWire'}>
        <path d={path} fill="none" stroke="currentColor" strokeWidth={on?2.4:1.6} vectorEffect="non-scaling-stroke"/>
        <path d={'M84 '+(y-3)+' L99 '+y+' L84 '+(y+3)+' Z'} fill="currentColor"/>
        {on && <path className="signal" pathLength="100" d={path} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>}
      </g>
    })}
  </svg>
}
export function Flow({frame, next}) {
  const {flow:g,action}=frame
  const decision=g.pass!==undefined
  const sources=g.sources||[]
  const incoming=sources.length>2?[sources[0],{name:'Other inputs',value:sources.slice(1).map(x=>compact(x.value)).join(', ')}]:sources
  const op=g.op==='copy'?action==='Return'?'Return':action==='Print'?'Print':'Copy':g.op==='input'?'Start':ops[g.op]||g.op
  if(!incoming.length) return <div className="flowStop"><CornerDownRight/>{frame.text}</div>
  return <div className="flowMap" aria-label="How the values flow">
    <div className="flowColumn">
      {incoming.map((s,i)=><div className="flowBox source" key={i}>
        <small title={s.name}>{s.name}</small><b title={JSON.stringify(s.value)}>{compact(s.value)}</b>
      </div>)}
    </div>
    <Wires two={incoming.length===2}/>
    <div className="flowTest">
      <div className={'flowSymbol '+(decision?'diamond':'')}><b>{op}</b></div>
      <span>{decision?'Compare':g.op==='input'?'Inputs':g.op==='copy'?'Value':'Calculate'}</span>
    </div>
    <Wires two={decision} selected={decision?Number(!g.pass):undefined} outgoing/>
    <div className="flowColumn">
      {decision?[true,false].map((truth,i)=>{
        const chosen=truth===g.pass
        const line=chosen?next?.at:g.lines?.[i]
        return <div key={i} className={'flowBox '+(chosen?'taken':'bypassed')}>
          <small>{chosen && <Check size={13} strokeWidth={3}/>} {truth?'True':'False'}{line?' · L'+line:''}</small>
          <strong>{truth?g.yes:g.no}</strong>
        </div>
      }):<div className="flowBox taken">
        <small>{g.sink}</small><b title={JSON.stringify(g.after)}>{compact(g.after)}</b>
      </div>}
    </div>
  </div>
}

function ArrayStrip({name,values,frame,previous,search,pos}) {
  const viewport=useRef(null)
  const read=frame.reads.filter(r=>r[0]===name).map(r=>r[1])
  const written=frame.changed===name && Number.isInteger(frame.index)?frame.index:-1
  const from=read.at(-1)
  const cursor=frame.laps.findLast(lap=>lap.array===name && Number.isInteger(lap.index))
  const vars=frame.vars
  const found=search && frame.action==='Return' && values[frame.result]===vars.target
  const index=written>=0?written:from??cursor?.index??(found?frame.result:vars.mid??vars.i)
  const size=values.length
  const place=i=>(i+0.5)*100/size+'%'
  const markers=Object.entries(vars).filter(([k,n])=>Number.isInteger(n) && n>=0 && n<size &&
    /^(i|j|k|l|r|left|right|lo|hi|low|high|mid|index|ptr|start|end)$/i.test(k))
  if(cursor && !markers.some(([k])=>k===cursor.variable)) markers.push([cursor.variable,cursor.index])
  const stack=Math.max(1,...markers.map(([,i])=>markers.filter(([,j])=>j===i).length))
  const extra=Math.max(0,stack-2)*16
  const range=search && Number.isInteger(vars.left) && Number.isInteger(vars.right)
  const candidate = search && frame.action==='Branch' && frame.flow.pass && frame.flow.yes==='Return'
  const move=written>=0 && from!==undefined && from!==written && frame.flow.op==='copy'
  const active=Number.isInteger(index)?index:-1
  const width=Math.min(130, Math.max(42,...values.map(x=>String(x).length*10+14)))
  useEffect(()=>{
    const box=viewport.current
    if (!box || active<0 || active>=size || box.scrollWidth<=box.clientWidth) return
    const x=(active+0.5)*box.scrollWidth/size
    const gap=box.scrollWidth/size/2
    if(x-gap<box.scrollLeft || x+gap>box.scrollLeft+box.clientWidth)
      box.scrollTo({left:x-box.clientWidth/2,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  },[active,size])
  return <div className="flowArray">
    <div className="arrayTitle">
      <strong>{name}</strong>
      {range ? <small>{Math.max(0,vars.right-vars.left+1)} of {size} in range</small>: <small>{size} items</small>}
      {search && <span>Target <b>{vars.target}</b></span>}
      {!search && written>=0 && <span>Index {written} · {String(previous?.vars[name]?.[written])} to {String(values[written])}</span>}
    </div>
    {size>0 && <div className="stripScroll" ref={viewport}>
      <div className="flowStrip" style={{'--extra':extra+'px',minWidth:size*width,gridTemplateColumns:'repeat('+size+',minmax(0,1fr))'}}>
        {values.map((v,i)=>{
          const dim=range && (i<vars.left || i>vars.right)
          const status=dim?'excluded':(found && i===frame.result)||(candidate && i===from)||i===written?'written':read.includes(i)||i===vars.mid||i===cursor?.index?'inspected':''
          return <div className={'flowSlot '+status} key={i}>
            <span>{i}</span>
            <b key={String(v)} title={String(v)}>{String(v)}</b>
          </div>
        })}
        {range && vars.left<=vars.right && <div className="rangeRail" style={{left:100*vars.left/size+'%',width:100*(vars.right-vars.left+1)/size+'%'}}/>}
        {markers.map(([k,i],n)=>{
          const level=markers.slice(0,n).filter(([,j])=>j===i).length
          return <div key={k} style={{left:place(i),bottom:33+extra-level*16}} className={'flowPointer '+(k==='mid'?'middle':'')}>
            {!level && <i/>}<span title={k}>{k}</span>
          </div>
        })}
        {move&&<span key={pos} className="flyCell" style={{'--origin':place(from),'--dest':place(written)}}>{String(values[written])}</span>}
      </div>
    </div>}
  </div>
}

export function Registers({frame,previous}) {
  const scalars=Object.entries(frame.vars).filter(([,v])=>!Array.isArray(v))
  if(!scalars.length) return null
  return <div className="registers">{scalars.map(([key,v])=>{
    const before=previous?.vars[key], changed=frame.changed===key
    return <div className={changed?'fresh':''} key={key}>
      <span>{key}</span>{changed && before!==undefined && before!==v && <del>{String(before)}</del>}
      <b key={String(v)}>{String(v)}</b>
    </div>
  })}</div>
}

export default function FlowScene({frames,pos,search,code,playing}) {
  const frame=frames[pos],previous=frames[pos-1],next=frames[pos+1]
  const lap=frame.laps.at(-1)
  const arrays=Object.entries(frame.vars).filter(([,v])=>Array.isArray(v))
  const [headline,reason]=explain(frames,pos,search)
  const expression=formula(frame.flow)
  return <>
    <div className="flowNarrative" aria-live={playing?'off':'polite'}>
      <div className="flowTag">
        <span><GitBranch size={15}/>Line {frame.at} · {frame.action}</span>
        {lap && lap.n>0 && <span><Repeat2 size={15}/>Pass {lap.n}</span>}
      </div>
      <h2>{headline}</h2>
      <p>{reason}</p>
    </div>
    <div className="flowCanvas">
      {arrays.map(([k,v])=><ArrayStrip key={k} name={k} values={v} frame={frame} previous={previous} pos={pos} search={search===k}/>)}
      <Flow key={pos} frame={frame} next={next}/>
      <div className="flowFormula" key={'f'+pos}>
        {frame.flow.op && frame.flow.op!=='copy' && frame.flow.op!=='input' && <code>{expression} {frame.flow.pass!==undefined?'is '+frame.flow.pass:'= '+compact(frame.flow.after)}</code>}
        <code>{code.split('\n')[frame.at-1]?.trim()}</code>
      </div>
    </div>
    <Registers frame={frame} previous={previous}/>
    {!!frame.output.length && <div className="flowConsole"><small>Console</small><code>{frame.output.slice(-8).join('   ')}</code>
      {frame.output.length>8 && <details><summary>All output</summary><code>{frame.output.join('\n')}</code></details>}</div>}
  </>
}
