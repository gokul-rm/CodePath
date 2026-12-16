// A conservative structural estimate for common interview solutions. No eval, compiler or network.
const unknown = (reason) => ({ time: 'Unclear', space: 'Unclear', reason })
export function analyse(source, language = '') {
  if (typeof source !== 'string' || !source.trim() || source.length > 60000)
    return unknown('Use a single function of up to 60,000 characters.')
  const python = /python|pypy/i.test(language) || /^\s*(?:async\s+)?def\s+\w+\s*\(/m.test(source)
  if (
    !python &&
    !(language
      ? /^(?:java|javascript|typescript|cpp|c|csharp|c\+\+|c#|js|ts)$/i.test(language)
      : /[{};]/.test(source))
  )
    return unknown('Estimates support Java, C, C++, C#, Python, JavaScript and TypeScript.')
  const code = source
    .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/g, '""')
    .replace(python ? /#.*/g : /\/\/.*|\/\*[\s\S]*?\*\//g, '')
  const functions = [
    ...code.matchAll(
      /\b(?:def|function|int|long|bool|boolean|double|float|void|string|String|var|let|const|auto|[a-zA-Z]+\[\])\s+(\w+)\s*(?:=\s*(?:function\s*)?)?\(/g,
    ),
  ]
  if (functions.length > 1)
    return unknown('Trace helper calls and recursion separately before combining bounds.')
  if (functions.some((m) => code.split(new RegExp('\\b' + m[1] + '\\s*\\(')).length > 2))
    return unknown('Recursion detected. Count branches, unique states and maximum stack depth.')
  if (
    /\b(?:dfs|bfs|recurse|backtrack|helper|solve|permutations|product|combinations|flatMap)\s*\(/i.test(
      code,
    )
  )
    return unknown('The number of reachable states or generated results affects this solution.')
  const loops = code.match(/\b(?:for|while)\b/g)?.length || 0
  const sorts = /\b(?:sort|sorted|stable_sort|qsort)\s*\(/.test(code)
  const grows =
    /\b(?:HashMap|HashSet|ArrayList|Map|Set|Stack|Queue|ArrayDeque|dict|list|set|unordered_map|unordered_set|vector|Array|StringBuilder|Counter|defaultdict)\b|new\s+\w+\s*\[|=\s*(?:\[\]|\{\})|\.append\(|\.push\(|\.push_back\(|\bsorted\(|\.(?:slice|split|toCharArray)\(/.test(
      code,
    )
  const matrix =
    /new\s+\w+\s*\[[^\]]+\]\s*\[[^\]]+\]|vector\s*<\s*vector|\[\s*\[.*\]\s*\*.+\bfor\b/.test(code)
  if (/\b(?:TreeMap|TreeSet|PriorityQueue|heapq|priority_queue|multiset|map<|set<)\b/.test(code))
    return unknown(
      'Ordered containers can add a logarithmic factor. Count insertions and removals.',
    )
  if (
    loops &&
    (/\.(?:indexOf|includes|slice|substring|splice|shift|count|findIndex)\(|\b(?:min|max|sorted)\s*\(\s*\w+\s*\)/.test(
      code,
    ) ||
      /\b(?:String|str)\s+\w+\s*=.*[\s\S]*\+=/.test(code))
  )
    return unknown('A copy, scan or string operation inside a loop may dominate its cost.')
  if (loops && /\b(?:for|while)\s*\(?\s*\w+\s*(?:<|<=|in)\s*(?:[0-9]+|range\(\d+\))/.test(code))
    return unknown('Check whether the loop bound is fixed or depends on the input.')
  if (/\bfor\s*\([^;]*;[^;]*<\s*\d+\s*;/.test(code))
    return unknown('A loop with a fixed bound may cost constant time.')
  const halves =
    /(?:>>=|\/=|\/\/=|\*=|<<=)\s*(?:2\b)|(?:>>=|<<=)\s*1\b|\b(?:mid|middle)\b/.test(code) &&
    /(?:>>|\/|\*=|<<)\s*=?\s*(?:2\b|1\b)/.test(code)
  const iteration =
    (python && /\b(?:sum|reversed)\s*\(/.test(code)) ||
    /\.(?:map|filter|reduce|forEach|some|every|split|slice|toCharArray)\(/.test(code)
  let depth = 0
  if (python) {
    const stack = []
    for (const line of code.replaceAll('\t', '    ').split('\n')) {
      const indent = line.search(/\S/)
      if (indent < 0) continue
      while (stack.length && stack.at(-1) >= indent) stack.pop()
      if (/^\s*(for|while)\b/.test(line)) stack.push(indent)
      depth = Math.max(depth, stack.length)
    }
  } else {
    const stack = []
    let waiting = false
    for (const token of code.match(/\b(?:for|while)\b|[{}]/g) || []) {
      if (stack.length > 120) return unknown('Nesting is too deep for a reliable estimate.')
      if (token === '}') stack.pop()
      else if (token === '{') {
        stack.push(waiting)
        waiting = false
      } else if (waiting)
        return unknown('Use braces around nested loops for a structural estimate.')
      else waiting = true
      depth = Math.max(depth, stack.filter(Boolean).length + Number(waiting))
    }
  }
  if (loops > depth && /\b(?:for|while)\s*\(/.test(code) && !python && !code.includes('{'))
    return unknown('Add braces to separate independent loops.')
  if (
    (loops && !depth) ||
    depth > 3 ||
    (loops && ((sorts && depth > 1) || iteration || (halves && loops > 1)))
  )
    return unknown('Mixed iteration patterns need a manual check of the inner work.')
  if (depth > 1 && /\bwhile\b/.test(code))
    return unknown('Nested pointers may advance only n times in total. Trace their movement.')
  if (!loops && !sorts && !iteration)
    return unknown(
      'No clear traversal was found. Check library calls, helper functions and allocations.',
    )
  const createsCollection = /\.(?:map|filter|split|slice|toCharArray)\(/.test(code)
  const space = matrix ? 'O(n²)' : grows || createsCollection ? 'O(n)' : sorts ? 'Unclear' : 'O(1)'
  if (sorts && loops) {
    const at = code.search(/\b(?:for|while)\b/)
    if (code.search(/\b(?:sort|sorted|stable_sort|qsort)\s*\(/) > at)
      return unknown('Check whether sorting runs once or during each iteration.')
  }
  const [time, why] = sorts
    ? [
        'O(n log n)',
        'A comparison sort dominates a single pass. Check the sorting implementation for extra space.',
      ]
    : depth >= 2
      ? [
          depth === 3 ? 'O(n³)' : 'O(n²)',
          'Assumes each nested loop spans n items. For different dimensions use their product.',
        ]
      : halves
        ? ['O(log n)', 'Assumes the search interval halves or the step doubles on every iteration.']
        : [
            'O(n)',
            'Assumes linear passes, constant work per item and average constant-time hash operations.',
          ]
  return {
    time,
    space,
    reason:
      why +
      (matrix
        ? ' A square table appears to be allocated.'
        : grows
          ? ' A collection may hold up to n items.'
          : ' Check hidden allocations and output size.'),
  }
}
