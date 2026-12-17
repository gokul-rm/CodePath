const topics = ['DSA', 'SQL', 'Java', 'OOP', 'Systems']

function shuffle(values) {
  const result = [...values]
  for (let i = result.length - 1; i > 0; i--) {
    const n = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[n]] = [result[n], result[i]]
  }
  return result
}

// Walk each topic in a cycle so consecutive completed rounds never repeat a prompt.
export function makeRound(bank, kind, completed) {
  const mixed = kind === 'Mock'
  if (!mixed && !topics.includes(kind)) throw Error('Unknown round')
  return shuffle(topics.map((topic, i) => {
    const pool = bank[mixed ? topic : kind]
    const index = mixed ? completed + 3 * i : completed * 5 + i
    const q = pool[index % pool.length]
    const options = shuffle(q.options)
    return { ...q, options, answer: options.indexOf(q.options[q.answer]), topic: mixed ? topic : kind }
  }))
}
