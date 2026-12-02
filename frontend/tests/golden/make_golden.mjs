// Run ONCE against the ORIGINAL (unmodified) rule engine to freeze its output.
import fs from 'node:fs'
import { analyzeMessage } from '../../src/utils/messageAnalyzer.js'
import { EXAMPLE_MESSAGES } from '../../src/data/exampleMessages.js'
const corpus = JSON.parse(fs.readFileSync(new URL('../../../shared/fixtures/messages.json', import.meta.url)))
const out = {}
for (const e of EXAMPLE_MESSAGES) out['example:' + e.id] = e.text
for (const m of corpus) out['fixture:' + m.id] = m.text
const res = {}
for (const [k, text] of Object.entries(out)) {
  const r = analyzeMessage(text)
  res[k] = { score: r.score, category: r.category, ids: r.indicators.map((i) => `${i.id}:${i.score}`) }
}
fs.writeFileSync(new URL('./rule-engine.golden.json', import.meta.url), JSON.stringify({ texts: out, results: res }, null, 1))
console.log(Object.entries(res).map(([k, v]) => `${String(v.score).padStart(3)} ${v.category.padEnd(10)} ${k.padEnd(26)} ${v.ids.join(' ')}`).join('\n'))
