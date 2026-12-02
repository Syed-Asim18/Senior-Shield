// Builds the plain-text version of a Complaint Toolkit checklist (for "Copy as plain text").
// Nothing here is saved or sent anywhere; the text goes only to the person's clipboard.
import { GROUPS } from '../data/toolkitData.js'

export function buildChecklistText({ category, items, ticked, ui, links }) {
  const t = ui.toolkit
  const lines = []
  const all = GROUPS.flatMap((g) => category.groups[g])
  const done = all.filter((id) => ticked.has(id)).length

  lines.push(t.copyHeading.toUpperCase())
  lines.push(`${t.copyIncident}: ${category.title}`)
  lines.push(`${t.copyDate}: ____ / ____ / ________`)
  lines.push(`${t.copyTicked}: ${t.count(done, all.length)}`)
  lines.push('')
  lines.push(t.disclaimer)
  lines.push('')
  lines.push(t.copyLegend)

  for (const group of GROUPS) {
    const ids = category.groups[group]
    if (!ids.length) continue
    lines.push('')
    lines.push(t.groups[group].toUpperCase())
    for (const id of ids) {
      const item = items[id]
      lines.push(`[${ticked.has(id) ? 'x' : ' '}] ${item.text} [${item.tag}]`)
    }
  }

  lines.push('')
  lines.push(t.nextTitle.toUpperCase())
  const next = [...(category.next ?? []), ...t.nextBase]
  next.forEach((step, i) => lines.push(`${i + 1}. ${step}`))

  lines.push('')
  lines.push(t.copyLinks.toUpperCase())
  for (const id of category.links) {
    const link = links[id]
    const name = t.links[id].name
    lines.push(link.tel ? `- ${name}: ${link.tel}` : `- ${name}: ${link.url}`)
  }
  lines.push('')
  lines.push(t.copyNever)
  return lines.join('\n')
}
