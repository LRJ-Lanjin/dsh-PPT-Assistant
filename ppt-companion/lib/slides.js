export const SLIDE_KINDS = [
  'content',
  'section',
  'quote',
  'stats',
  'closing',
  'practice',
  'card',
  'timeline',
  'process',
  'compare',
  'table',
  'chart',
]

function stringList(value) {
  return Array.isArray(value) ? value.map((item) => String(item)) : []
}

function pairs(value) {
  return Array.isArray(value)
    ? value
        .filter((item) => item && typeof item === 'object')
        .map((item) => ({
          title: String(item.title || ''),
          text: String(item.text || ''),
          label: String(item.label || ''),
          q: String(item.q || ''),
          a: String(item.a || ''),
        }))
    : []
}

export function normalizeSlides(input) {
  if (!Array.isArray(input)) return []
  return input
    .filter((item) => item && typeof item === 'object')
    .map((item) => ({
      kind: SLIDE_KINDS.includes(item.kind) ? item.kind : 'content',
      title: String(item.title || ''),
      subtitle: item.subtitle ? String(item.subtitle) : '',
      body: item.body ? String(item.body) : '',
      bullets: stringList(item.bullets),
      stats: Array.isArray(item.stats)
        ? item.stats
            .filter((stat) => stat && typeof stat === 'object')
            .map((stat) => ({ value: String(stat.value ?? ''), label: String(stat.label ?? '') }))
        : [],
      cards: pairs(item.cards),
      items: pairs(item.items),
      steps: stringList(item.steps),
      left: item.left && typeof item.left === 'object'
        ? { title: String(item.left.title || ''), bullets: stringList(item.left.bullets) }
        : null,
      right: item.right && typeof item.right === 'object'
        ? { title: String(item.right.title || ''), bullets: stringList(item.right.bullets) }
        : null,
      table: item.table && typeof item.table === 'object'
        ? {
            headers: stringList(item.table.headers),
            rows: Array.isArray(item.table.rows)
              ? item.table.rows.map((row) => (Array.isArray(row) ? row.map((cell) => String(cell)) : [String(row)]))
              : [],
          }
        : null,
      chart: item.chart && typeof item.chart === 'object'
        ? {
            type: ['bar', 'barH', 'line', 'pie', 'doughnut'].includes(item.chart.type) ? item.chart.type : 'bar',
            categories: stringList(item.chart.categories),
            series: Array.isArray(item.chart.series)
              ? item.chart.series
                  .filter((entry) => entry && typeof entry === 'object')
                  .map((entry) => ({ name: String(entry.name || ''), values: Array.isArray(entry.values) ? entry.values : [] }))
              : [],
          }
        : null,
      quote: item.quote ? String(item.quote) : '',
      note: item.note ? String(item.note) : '',
    }))
}

