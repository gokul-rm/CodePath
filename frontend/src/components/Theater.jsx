import React, {useEffect,useMemo,useRef} from 'react'
import {Check, X, ArrowRight, Crosshair, Terminal, MousePointerClick} from 'lucide-react'
import {explain, compact, formula} from '../utils/explain.js'
import {Flow, Registers} from './FlowScene'

export function NightSky(){
  return <div className="nightSky" aria-hidden="true">
    {Array.from({length:68},(_,i)=><i key={i} style={{left:(i*67.24%99)+'%',top:(i*i*3.713%72)+'%',animationDelay:-(i%19)*.54+'s',animationDuration:4+(i%5)+'s',width:i%7===0?3:1.6}}/>)}
    <div className="meteor"/><div className="meteor second"/>
  </div>
}

const valid=(v,n)=>Number.isInteger(v) && v>=0 && v<n
function Tiles({name,values,frame,previous,search,pos,retarget,inspect}) {
  const box=useRef(null), n=values.length, v=frame.vars
  const read=frame.reads.filter(([k])=>k===name).map(([,i])=>i)
  const lap=frame.laps.findLast(l=>l.array===name && Number.isInteger(l.index))
  const dest=frame.changed===name && Number.isInteger(frame.index)?frame.index:-1
  const range=search && Number.isInteger(v.left) && Number.isInteger(v.right)
  const success=search && ((frame.action==='Return' && values[frame.result]===v.target) ||
    (frame.action==='Branch' && frame.flow.pass && ['==','==='].includes(frame.flow.op) && read.length))
  const midpoint=search && valid(v.mid,n) && (!range || (v.mid>=v.left && v.mid<=v.right))?v.mid:undefined
  const hit=success && frame.action==='Return'?frame.result:undefined
  const current=dest>=0?dest:hit??read.at(-1)??lap?.index??midpoint??(valid(v.i,n)?v.i:-1)
  const pointer=search?'mid':lap?.variable || Object.keys(v).find(k=>/^(i|j|k|idx|index|ptr)$/.test(k)&&v[k]===current)
  const endpoints=Object.entries(v).filter(([key,x])=>/^(left|right|lo|hi|start|end|low|high|l|r)$/.test(key)&&valid(x,n))
  const pointerAt=i=>100*(i+.5)/n+'%'
  const shift=search && range && frame.action==='Update' && ['left','right'].includes(frame.changed)
  const edge=shift ? frame.flow.before : null
  const source=read.at(-1)
  const copy=dest>=0 && source!==undefined && dest!==source && frame.flow.op==='copy'
  const min=Math.max(37,Math.min(132,Math.max(...values.map(t=>compact(t).length))*11+14))
  useEffect(()=>{
    const el=box.current
    if(!el || current<0 || el.scrollWidth<=el.clientWidth)return
    const x=(current+.5)*el.scrollWidth/n
    const pad=el.scrollWidth/n*.6
    if(x-pad<el.scrollLeft || x+pad>el.scrollLeft+el.clientWidth)
      el.scrollTo({left:x-el.clientWidth/2,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  },[current,n])
  if(!n)return <div className="emptyArray">{name} = [ ]</div>
  return <div className="tileScroll" ref={box}>
    <div className="tileRow" style={{'--count':n, minWidth:min*n, maxWidth:Math.max(240,132*n)}} aria-label={name+' array'}>
      {values.map((val,i)=>{
        const faded=range && (i<v.left || i>v.right)
        const active=i===current||read.includes(i)
        const matched=active && success || i===dest
        const label=search?'Search for '+val+' at index '+i:'Inspect '+name+'['+i+'] = '+val
        return <div key={i} className={'tileHolder '+(faded?'discard ':matched?'win ':active?'selectedTile ':'')}>
          <button onClick={()=>search?retarget(val):inspect(name,i)} aria-label={label} title={label}
            className="numberTile" style={{'--digits':compact(val).length,'--order':i}}>
            <b key={String(val)}>{compact(val)}</b>
            <span>{i}</span>
            {matched && <Check size={15} className="tileTick"/>}
          </button>
        </div>
      })}
      {current>=0 && pointer && <span className={'needle '+(success?'win':'')} style={{left:pointerAt(current)}}>{success?'Found':pointer}</span>}
      {range && v.left<=v.right && <i className="rangeBeam" style={{left:pointerAt(v.left),width:100*(v.right-v.left)/n+'%'}}/>}
      {shift && valid(edge,n) && valid(v[frame.changed],n) && <span className="boundaryTrail" key={pos}
        style={{'--from':pointerAt(edge),'--to':pointerAt(v[frame.changed])}}/>}
      {endpoints.map(([k,i])=>{
        const same=endpoints.filter(([,x])=>x===i)
        if(same[0][0]!==k) return null
        return <span key={k} className="endNeedle" style={{left:pointerAt(i)}}>{same.length===2 && n>5 ? (i===0 || i===n-1?'L · R':same.map(([key])=>key).join(' · ')):same.map(([key])=>key).join(' · ')}</span>
      })}
      {copy && <div key={pos} className="tileTransfer" style={{'--from':pointerAt(source),'--to':pointerAt(dest)}}>{values[dest]}</div>}
      {dest>=0 && <span className="oldValue" key={'old'+pos} style={{left:pointerAt(dest)}}>{String(previous?.vars[name]?.[dest])}</span>}
    </div>
  </div>
}

function Equation({frame,next,pos,search}){
  const g=frame.flow
  if(!g.op || g.op==='input')return <div className="equation quietEq">{frame.action==='Input'?'Inputs ready':frame.text}</div>
  const decision=g.pass!==undefined
  const source=g.sources[0]
  const left=g.op==='copy'?(source.name==='Number'?compact(source.value):source.name):formula(g)
  const right=decision?(g.pass?g.yes:g.no):g.sink+' = '+compact(g.after)
  const effect=decision && next?.flow.sink && next.action!=='Print' &&
    (frame.action==='Branch' && (g.pass || g.no!=='Skip block')) ? next.flow.sink+' = '+compact(next.flow.after):right
  return <div className={'equation '+(frame.action==='Return'?'complete':'')} key={pos}>
    <code>{left}</code>
    {decision && <span className={g.pass?'truth':'falsehood'}>{g.pass?<Check/>:<X/>}{g.pass?'True':'False'}</span>}
    <ArrowRight className="eArrow"/>
    <code>{effect}</code>
  </div>
}

function ScalarScene({frame,previous,frames,pos}){
  const entries=Object.entries(frame.vars).filter(([,v])=>!Array.isArray(v))
  if(!entries.length)return null
  return <div className="scalarStage">
    {entries.map(([k,v])=>{
      const before=previous?.vars[k]
      const points=frames.slice(Math.max(0,pos-45),pos+1).map(f=>f.vars[k]).filter(x=>typeof x==='number')
      const min=Math.min(...points,0),max=Math.max(...points,1)
      return <section key={k} className={frame.changed===k?'modified':''}>
        <small>{k}</small>
        <div key={String(v)}>{before!==undefined && before!==v && <del>{String(before)}</del>} {String(v)}</div>
        {points.length>1 && <svg viewBox="0 0 140 32" preserveAspectRatio="none" aria-hidden="true">
          <polyline fill="none" stroke="currentColor" strokeWidth="2.5" points={points.map((p,i)=>[140*i/(points.length-1),30-(p-min)*28/(max-min)].join(',')).join(' ')}/>
        </svg>}
      </section>
    })}
  </div>
}

export default function Theater({frames,pos,code,search,playing,diagram,retarget,jump,showCode}) {
  const frame=frames[pos], previous=frames[pos-1], next=frames[pos+1], lap=frame.laps.at(-1)
  const [title,note]=explain(frames,pos,search)
  const editableSearch=search && Object.hasOwn(frames[0]?.vars || {},'target')
  const arrays=Object.entries(frame.vars).filter(([,v])=>Array.isArray(v))
  const [detail,setDetail]=React.useState(null)
  useEffect(()=>setDetail(null),[pos,frames,diagram])
  const visits=useMemo(()=>detail?frames.flatMap((f,i)=>f.reads.some(([k,n])=>k===detail[0]&&n===detail[1]) || (f.changed===detail[0]&&f.index===detail[1])?[i]:[]):[],[frames,detail])
  const inspect=(key,i)=>{jump(pos);setDetail([key,i])}
  return <div className={'storyViewport '+(diagram?'isDiagram':'')} key={diagram?'flow':'scene'}>
    <div className="storyContent">
      <div className="sceneTitle" aria-live={playing?'off':'polite'}>
        <div className="storyMeta">
          {editableSearch && <button className="targetBadge" title="Pick any array tile to set the target" onClick={()=>{jump(pos);setDetail(['target'])}}><Crosshair/>Target <b>{frame.vars.target}</b></button>}
          {lap?.n>0 && <span>Pass {lap.n}</span>}
          <button onClick={showCode} title="Show this line in the code">Line {frame.at}</button>
        </div>
        <div key={pos} className="storyWords"><h1>{title}</h1><p>{note}</p></div>
      </div>
      {diagram ? <div className="diagramBody">
        <Flow key={pos} frame={frame} next={next}/>
        <Registers frame={frame} previous={previous}/>
      </div>:<>
        <div className="objects">
          {arrays.length?arrays.map(([k,v])=><div key={k} className="tileGroup">
            {arrays.length>1 && <small>{k}</small>}
            <Tiles {...{frame,previous,pos,inspect,retarget}} name={k} values={v} search={search===k}/>
          </div>):<ScalarScene {...{frame,previous,frames,pos}}/>}
        </div>
        <Equation {...{frame,next,pos,search}}/>
        {detail ? <div className="detailLine">
          {detail.length===1?'Select a number in the array to search for it.':<>
            <b>{detail[0]}[{detail[1]}] = {String(frame.vars[detail[0]]?.[detail[1]])}</b>
            {visits.length?<button onClick={()=>jump(visits.find(i=>i>pos)??visits[0])}>Jump to next use</button>:'No reads or writes'}
          </>}
          <button aria-label="Close hint" onClick={()=>setDetail(null)}><X size={15}/></button>
        </div>:editableSearch?<button className="tileHint" onClick={()=>{jump(pos);setDetail(['target'])}}><MousePointerClick/>Choose any number to search again</button>:
          arrays.length>0 && <Registers frame={frame} previous={previous}/>}
      </>}
      {frame.output.length>0 && <div className="sceneLog"><Terminal size={15}/> {frame.output.slice(-6).join('  ·  ')}</div>}
    </div>
  </div>
}
