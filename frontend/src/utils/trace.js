// Parse an allowlist of statements. Pasted text is never passed to a JS engine.
const precedence = new Map([
  ['||', 1], ['&&', 2], ['==', 3], ['!=', 3], ['===', 3], ['!==', 3],
  ['<', 4], ['<=', 4], ['>', 4], ['>=', 4], ['+', 5], ['-', 5],
  ['*', 6], ['/', 6], ['%', 6],
])
const types = ['int','boolean','void','let','const','var']
const fail = (line, message) => { throw Error('Line ' + line + ' · ' + message) }

function tokenize(code) {
  if (code.length > 16000) throw Error('Paste one function of up to 16,000 characters.')
  const pattern = /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|[a-zA-Z_$][\w$]*|\d+(?:\.\d+)?|===|!==|==|!=|>=|<=|\+\+|--|[+\-*/%]=|&&|\|\||[{}()[\].,;:+\-*/%!<>=]/gy
  let tokens = [], line = 1
  while (pattern.lastIndex < code.length) {
    const token = pattern.exec(code)?.[0]
    if (!token) fail(line, 'Use numeric or boolean expressions, arrays and simple loops.')
    if (!/^(?:\s|\/\/|\/\*)/.test(token)) tokens.push({ value:token, line })
    line += token.split('\n').length - 1
    if (tokens.length > 3000) fail(line, 'This example is too long. Try a smaller function.')
  }
  tokens.push({value:'<end>',line})
  return tokens
}

function parse(code) {
  const tokens = tokenize(code)
  let pos = 0, java = false
  const peek = (n=0) => tokens[pos+n]?.value
  const line = () => tokens[pos].line
  const take = value => {
    if (peek() !== value) return false
    pos++
    return true
  }
  function expect(value) {
    if (!take(value)) fail(line(), 'Expected “' + value + '” near “' + peek() + '”.')
  }
  function name() {
    if (!/^[a-zA-Z_$]/.test(peek()) || peek().length > 64)
      fail(line(), 'Expected a short variable name near “' + peek() + '”.')
    return tokens[pos++].value
  }
  function readType() {
    if (!types.includes(peek())) return ''
    const type = tokens[pos++].value
    if (['int','boolean','void'].includes(type)) java = true
    if (take('[')) expect(']')
    return type
  }
  function expression(min=1) {
    const at = line()
    let left
    if (take('(')) {
      left = expression()
      expect(')')
    } else if (['!','-','+'].includes(peek())) {
      left = { op:'unary', sign:tokens[pos++].value, arg:expression(7), at }
    } else if (/^\d/.test(peek())) {
      left = { op:'value', value:Number(tokens[pos++].value), at }
    } else if (peek()==='true' || peek()==='false') {
      left = { op:'value', value:tokens[pos++].value==='true', at }
    } else {
      if (take('new')) {
        expect('int'); expect('[')
        if (!take(']')) {
          const size = expression()
          expect(']')
          return {op:'allocate',size,at}
        }
      }
      if (peek()==='[' || peek()==='{') {
        const end = take('[') ? ']' : (expect('{'), '}')
        const values = []
        if (peek()!==end) do { values.push(expression()) } while (take(',') && peek()!==end)
        expect(end)
        left = {op:'array',values,at}
      } else if (peek()==='Math' && peek(1)==='.') {
        pos+=2
        const method = name()
        if (!['min','max','floor','ceil','abs','trunc'].includes(method))
          fail(at, 'Try Math.min, max, floor, ceil, abs or trunc.')
        expect('(')
        const args = [expression()]
        while(take(',')) args.push(expression())
        expect(')')
        left = {op:'math',method,args,at}
      } else {
        const id = name()
        left = { op:'read', id, at }
        if (take('[')) { left.index=expression(); expect(']') }
        else if (take('.')) { expect('length'); left.lengthOf=true }
        if (peek()==='(') fail(at,'Calls to ' + id + ' are outside this simulator. Paste one self-contained function.')
      }
    }
    while (precedence.get(peek()) >= min) {
      const op = tokens[pos++].value
      left = {op, left, right:expression(precedence.get(op)+1), at}
    }
    return left
  }
  function changes() {
    const at = line(), type = readType(), rows = []
    do {
      const prefix = ['++','--'].includes(peek()) ? tokens[pos++].value : ''
      const id = name()
      let index
      if (take('[')) { index=expression(); expect(']') }
      const op = prefix || peek()
      if (!['++','--','=','+=','-=','*=','/=','%='].includes(op))
        fail(at,'Expected an assignment or increment for ' + id + '.')
      if (!prefix) pos++
      if (type && (index || op!=='=')) fail(at,'Initialise the variable with =.')
      const rhs = ['++','--'].includes(op) ? {op:'value',value:1,at} : expression()
      rows.push({kind:'set', at, type, id, index, op, rhs})
    } while (take(','))
    return rows
  }
  function block() {
    expect('{')
    const body = []
    while (!take('}')) {
      if (peek()==='<end>') fail(line(),'Missing closing brace.')
      body.push(statement())
    }
    return body
  }
  const body = () => peek()==='{' ? block() : [statement()]
  function statement() {
    const at = line()
    if (take('if') || take('while')) {
      const kind = tokens[pos-1].value
      expect('('); const test = expression(); expect(')')
      const yes = body(), no = kind==='if' && take('else') ? body() : []
      return {kind, at, test, yes, no}
    }
    if (take('for')) {
      expect('(')
      if (types.includes(peek()) && [':','of'].includes(peek(2))) {
        readType(); const id=name(); pos++
        const list=expression(); expect(')')
        return {kind:'each',at,id,list,yes:body()}
      }
      const init = take(';') ? [] : changes()
      if (init.length) expect(';')
      const test = peek()===';' ? {op:'value',value:true,at} : expression()
      expect(';')
      const next = peek()===')' ? [] : changes()
      expect(')')
      return {kind:'for',at,init,test,next,yes:body()}
    }
    let row
    if (take('return')) row={kind:'return',at,value:expression()}
    else if (take('break') || take('continue')) row={kind:tokens[pos-1].value,at}
    else if (peek()==='console' || peek()==='System') {
      if (take('console')) { expect('.'); expect('log') }
      else { expect('System'); expect('.'); expect('out'); expect('.'); expect('println') }
      expect('('); row={kind:'print',at,value:expression()}; expect(')')
    } else row={kind:'changes',at,rows:changes()}
    if (!take(';') && peek()!=='}' && peek()!=='<end>' && line()===tokens[pos-1].line)
      fail(line(),'Expected a semicolon near “' + peek() + '”.')
    return row
  }
  take('public')
  const wrapper = take('class')
  if (wrapper) { name(); expect('{'); java=true }
  take('public'); take('private'); take('static')
  const params=[], arrayParams=new Set()
  const signatureLine = line()
  let rows=[]
  const start=pos
  const fn=take('function')
  if (!fn) readType()
  if (fn || (pos>start && peek(1)==='(')) {
    const method = name(); expect('(')
    if (method === 'main' && take('String')) {
      expect('['); expect(']'); name()
    } else if (peek()!==')') do {
      readType()
      if(tokens[pos-1].value===']') arrayParams.add(peek())
      params.push(name())
    } while(take(','))
    expect(')')
    rows=block()
  } else {
    pos=start
    while (peek()!=='<end>' && peek()!=='}') rows.push(statement())
  }
  if (wrapper) expect('}')
  if (peek()!=='<end>') fail(line(),'Paste one function or a single sequence of statements.')
  if (!rows.length) throw Error('Paste some code to step through.')
  for(let i=0;i<tokens.length;i++) {
    const id=tokens[i].value
    if (params.includes(id) && (tokens[i+1].value==='[' || tokens[i+1].value==='.' ||
        ['of',':'].includes(tokens[i-1]?.value))) arrayParams.add(id)
  }
  return {rows,params,java,signatureLine,arrayParams}
}

const show = x => JSON.stringify(x)
const scalar = x => typeof x === 'boolean' || (Number.isFinite(x) && Math.abs(x) <= Number.MAX_SAFE_INTEGER)
function check(x, at) {
  if (Array.isArray(x) ? x.length > 100 || !x.every(scalar) : !scalar(x))
    fail(at,'Use finite numbers, booleans or flat arrays of at most 100 values.')
  return x
}

function simulate({ rows, params, java, signatureLine }, input) {
  const frames = [], scopes = [new Map()], output = [], constants = new Set()
  // Retain evaluated operands for the visual graph. Never evaluate an expression
  // twice for display, including the skipped side of a short-circuit expression.
  const evaluated = new WeakMap()
  let flow = {}, laps = []
  let reads = [], budget = 30000, cells = 0
  function scope(id, at) {
    for (let i=scopes.length-1;i>=0;i--) if (scopes[i].has(id)) return scopes[i]
    fail(at, 'Unknown variable “' + id + '”. Declare it or include it as a parameter.')
  }
  function declare(id,value,at,type) {
    const current = scopes.at(-1)
    if (current.has(id)) fail(at,'Duplicate declaration of ' + id + '.')
    if (current.size >= 32) fail(at,'Use fewer variables in this example.')
    current.set(id,check(value,at))
    if (type==='const') constants.add(currentKey(current,id))
  }
  function currentKey(current,id) { return scopes.indexOf(current) + ':' + id }
  function record(at, action, text, changed='', index=null, result) {
    const vars = Object.create(null)
    for (const group of scopes) for(const [k,v] of group) {
      vars[k] = Array.isArray(v) ? v.slice() : v
      cells += Array.isArray(v) ? v.length : 1
    }
    if (output.length>150) fail(at,'Console limit reached. Print fewer values.')
    if (frames.length>=1000 || cells>120000)
      fail(at,'Trace limit reached. Try a smaller input or check the loop condition.')
    frames.push({at,action,text,changed,index,vars,reads,output:output.slice(),result,
      flow, laps:laps.map(lap=>({...lap}))})
    flow={}
    reads=[]
  }
  function number(x, at) {
    if (typeof x!=='number') fail(at,'Arithmetic requires numbers.')
    return x
  }
  function calc(op, a, b, at) {
    if (op==='==' || op==='===') return a===b
    if (op==='!=' || op==='!==') return a!==b
    number(a,at); number(b,at)
    if ((op==='/' || op==='%') && !b) fail(at,'Division by zero.')
    const result = {
      '+':()=>a+b, '-':()=>a-b, '*':()=>a*b, '/':()=>java?Math.trunc(a/b):a/b, '%':()=>a%b,
      '<':()=>a<b, '>':()=>a>b, '<=':()=>a<=b, '>=':()=>a>=b,
    }[op]()
    if (java && typeof result==='number' && (result>2147483647 || result< -2147483648))
      fail(at,'This simulator does not model Java integer overflow.')
    return check(result,at)
  }
  function access(v,i,at) {
    if (!Array.isArray(v) || !Number.isInteger(i) || i<0 || i>=v.length)
      fail(at,'Index ' + i + ' is outside the array. Check the loop bounds.')
    return v[i]
  }
  function value(e) {
    const v = evaluate(e)
    evaluated.set(e,v)
    return v
  }
  function evaluate(e) {
    const {op,at,id} = e
    if (--budget<0) fail(at,'Calculation limit reached. Try a smaller input.')
    switch(op) {
      case 'value': return check(e.value, at)
      case 'unary': {
        const x=value(e.arg)
        return e.sign==='!' ? !x : e.sign==='-' ? -number(x,at) : number(x,at)
      }
      case 'allocate': {
        const n=value(e.size)
        if (!Number.isInteger(n) || n<0 || n>100) fail(at,'Use an array size from 0 to 100.')
        return Array(n).fill(0)
      }
      case 'array': return check(e.values.map(value),at)
      case 'math': {
        const args=e.args.map(x=>number(value(x),at))
        if (!['min','max'].includes(e.method) && args.length!==1) fail(at,'Expected one argument.')
        return check(Math[e.method](...args),at)
      }
      case 'read': {
        const v=scope(id,at).get(id)
        if (e.lengthOf) {
          if (!Array.isArray(v)) fail(at,'Only arrays have a length here.')
          return v.length
        }
        if (!e.index) return v
        const i=value(e.index)
        reads.push([id,i])
        return access(v,i,at)
      }
      case '&&': return value(e.left) && value(e.right)
      case '||': return value(e.left) || value(e.right)
      default: return calc(op,value(e.left),value(e.right),at)
    }
  }
  function nameOf(e, depth=0) {
    if (depth>4) return '…'
    if (e.op==='read') return e.id + (e.index ? '['+evaluated.get(e.index)+']' : e.lengthOf ? '.length' : '')
    if (e.op==='value') return String(e.value)
    if (e.op==='math') return 'Math.'+e.method
    if (e.op==='unary') return e.sign+nameOf(e.arg,depth+1)
    if (e.left) return '('+nameOf(e.left,depth+1)+' '+e.op+' '+nameOf(e.right,depth+1)+')'
    return 'Array'
  }
  function display(v) { return Array.isArray(v) ? v.slice() : v }
  function part(e) {
    const v=display(evaluated.get(e))
    return {name:e.op==='value'?'Number':nameOf(e),value:v}
  }
  function describe(e) {
    if(e.op==='math') return {op:e.method, sources:e.args.map(part)}
    if(e.left && !['&&','||'].includes(e.op)) return {op:e.op,sources:[part(e.left),part(e.right)]}
    if(e.op==='unary') return {op:e.sign,sources:[part(e.arg)]}
    if(e.op==='&&' || e.op==='||') {
      const a=evaluated.get(e.left)
      const skipped=e.op==='&&'?!a:!!a
      return {op:e.op, sources:skipped?[part(e.left)]:[part(e.left),part(e.right)],skipped}
    }
    return {op:'copy',sources:[part(e)]}
  }
  function destination(row, fallback) {
    if (!row) return fallback
    if (row.kind==='changes') return 'Set '+row.rows[0].id
    return ({return:'Return',print:'Print',if:'Check next',break:'Leave loop',continue:'Next pass'})[row.kind] || 'Start loop'
  }
  function condition(test) {
    if (['==','===','!=','!==','<','>','<=','>='].includes(test.op)) {
      const a=value(test.left), b=value(test.right)
      const pass=calc(test.op,a,b,test.at)
      flow={...describe(test),pass}
      if (scalar(a) && scalar(b))
        return [pass, show(a)+' '+test.op+' '+show(b)+' is '+pass+'.']
      return [pass, 'The reference comparison is '+pass+'.']
    }
    const pass=!!value(test)
    flow={...describe(test),pass}
    return [pass, 'The condition is '+pass+'.']
  }
  function update({id, type, at, rhs, index, op}) {
    const target=type ? null : scope(id,at)
    const i=index ? value(index) : null
    const old=index ? access(target.get(id),i,at) : target?.get(id)
    const operand=value(rhs)
    const next=op==='=' ? operand : calc(op[0],old,operand,at)
    const sink=id+(index?'['+i+']':'')
    flow={...(op==='='?describe(rhs):{op:op[0],sources:[{name:sink,value:display(old)},part(rhs)]}),
      sink, before:display(old), after:display(next)}
    if (type) declare(id,next,at,type)
    else if (index) {
      if (!scalar(next)) fail(at,'Nested arrays are not supported.')
      target.get(id)[i]=next
    } else {
      if (constants.has(currentKey(target,id))) fail(at,'Cannot reassign a constant.')
      target.set(id,next)
    }
    const label = id + (index ? '['+i+']' : '')
    const text = type ? 'Set ' + label + ' to ' + show(next) + '.' :
      label + ' changes from ' + show(old) + ' to ' + show(next) + '.'
    record(at,type?'Initialise':'Update',text,id,i)
  }
  function scoped(fn) {
    scopes.push(new Map())
    const signal = fn()
    for (const key of scopes.at(-1).keys()) constants.delete(currentKey(scopes.at(-1),key))
    scopes.pop()
    return signal
  }
  function run(list) {
    for (const row of list) {
      const {kind,at,yes,test}=row
      if (--budget<0) fail(at,'Calculation limit reached.')
      if (kind==='changes') row.rows.forEach(update)
      else if (kind==='return' || kind==='print') {
        const v=value(row.value)
        flow={...describe(row.value),sink:kind==='return'?'Result':'Console',after:display(v)}
        if (kind==='print') output.push(show(v))
        record(at,kind==='return'?'Return':'Print',(kind==='return'?'Return ':'Print ')+show(v)+'.','','',kind==='return'?v:undefined)
        if (kind==='return') return kind
      } else if (kind==='break' || kind==='continue') {
        record(at,'Control',kind==='break'?'Leave the loop.':'Skip to the next iteration.')
        return kind
      } else if (kind==='if') {
        const [pass,why]=condition(test)
        flow.yes=destination(yes[0],'Continue')
        flow.no=destination(row.no[0],'Skip block')
        flow.lines=[yes[0]?.at,row.no[0]?.at]
        record(at,'Branch',why+(pass?' Enter the if branch.':row.no.length?' Enter the else branch.':' Skip this branch.'))
        const signal=scoped(()=>run(pass?yes:row.no))
        if (signal) return signal
      } else {
        const signal=scoped(()=>{
          row.init?.forEach(update)
          const array=row.list && value(row.list)
          if (row.list && !Array.isArray(array)) fail(at,'Expected an array to iterate over.')
          laps.push({at,n:0,array:row.list?.id,variable:row.id})
          for(let n=0; ; n++) {
            const [pass,why]=array ? [n<array.length,''] : condition(test)
            laps.at(-1).n=n+Number(pass)
            laps.at(-1).index=array && pass ? n : null
            if(array) {
              flow={pass, op:'<', sources:[{name:'Index',value:n},{name:'Length',value:array.length}]}
            }
            flow.yes=array&&pass ? row.id+' = '+array[n] : 'Run body'
            flow.no='Leave loop'
            flow.lines=[yes[0]?.at,undefined]
            if (array && pass) {
              scopes.at(-1).set(row.id,array[n])
              reads.push([row.list.id,n])
            }
            record(at,'Loop',pass?'Iteration ' + (n+1) + (array?' · '+row.id+' = '+array[n]: ' · '+why):(why+' Leave the loop.').trim(),pass?row.id:'')
            if (!pass) break
            const stop=scoped(()=>run(yes))
            if(stop==='return') return stop
            if(stop==='break') break
            row.next?.forEach(update)
          }
        })
        laps.pop()
        if(signal) return signal
      }
    }
  }
  if (input.length>8000) throw Error('Use a smaller input.')
  let args
  try { args=JSON.parse(input.trim() || '{}') } catch { throw Error('Enter inputs as JSON, for example {"nums":[2,5,8],"target":5}.') }
  if (args===null || typeof args!=='object' || Array.isArray(args)) throw Error('Enter an object with the parameter names.')
  const missing=params.filter(id=>!Object.hasOwn(args,id))
  if (missing.length) throw Error('Add these inputs by name: '+missing.join(', ')+'.')
  for (const id of params) declare(id,args[id],1)
  for (const id of Object.keys(args)) if (!params.includes(id)) fail(1,'No parameter named ' + id + '. Remove unused inputs.')
  if (params.length) {
    flow={sources:params.map(name=>({name,value:display(args[name])})),op:'input',sink:'Start',after:params.length===1?'1 input':params.length+' inputs'}
    record(signatureLine,'Input','Start with '+params.join(', ')+'.')
  }
  const stop=run(rows)
  if (stop && stop!=='return') fail(frames.at(-1).at,stop+' needs an enclosing loop.')
  if (!stop) record(frames.at(-1)?.at || 1,'Done','Reached the end of the code.')
  return frames
}
export function suggestInputs(code) {
  try {
    const { params, arrayParams } = parse(code)
    return JSON.stringify(Object.fromEntries(params.map(id => {
      const array = arrayParams.has(id) || /^(nums|arr|array|values|prices|numbers|heights|data|list)$/i.test(id)
      return [id, array ? [2,4,7,11] : id==='target' ? 7 : 3]
    })))
  } catch { return '{}' }
}
export function trace(code, input='{}') {
  try { return simulate(parse(code),input) }
  catch (error) {
    if (error instanceof RangeError) throw Error('Too deeply nested. Try a shorter expression.')
    throw error
  }
}
