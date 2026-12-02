// Local topic search. Every typed word must match the START of a word in the topic's
// title, summary or keywords (so "pin" finds "UPI PIN" but not "shipping").
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export function filterTopics(topics, query, category = 'all') {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean).map((w) => new RegExp(`(^|[^a-z0-9])${escape(w)}`))
  return topics.filter((topic) => {
    if (category !== 'all' && topic.category !== category) return false
    const text = `${topic.title} ${topic.summary} ${topic.keywords.join(' ')}`.toLowerCase()
    return words.every((re) => re.test(text))
  })
}
