import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const FILE = resolve('src/data/cnEvents.json')

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

function isIsoDate(value) {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value))
}

function isHttpUrl(value) {
  if (typeof value !== 'string') return false
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

const raw = await readFile(FILE, 'utf8')
const data = JSON.parse(raw)

assert(data && typeof data === 'object', 'cnEvents.json root must be an object')
assert(isIsoDate(data.updatedAt), 'updatedAt must be a valid ISO-8601 date string')

const { patch, activities } = data
assert(patch && typeof patch === 'object', 'patch section is required')
assert(typeof patch.version === 'string' && patch.version.trim(), 'patch.version is required')
assert(typeof patch.title === 'string' && patch.title.trim(), 'patch.title is required')
assert(isHttpUrl(patch.notesUrl), 'patch.notesUrl must be a valid http(s) URL')
assert(Array.isArray(patch.notes) && patch.notes.length > 0, 'patch.notes must be a non-empty array')

for (const [index, section] of patch.notes.entries()) {
  assert(typeof section.category === 'string' && section.category.trim(), `patch.notes[${index}].category is required`)
  assert(typeof section.color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(section.color), `patch.notes[${index}].color must be a #RRGGBB hex color`)
  assert(Array.isArray(section.items) && section.items.length > 0, `patch.notes[${index}].items must be a non-empty array`)
}

assert(Array.isArray(activities) && activities.length > 0, 'activities must be a non-empty array')
const seenIds = new Set()

for (const [index, act] of activities.entries()) {
  const prefix = `activities[${index}]`
  assert(typeof act.id === 'string' && act.id.trim(), `${prefix}.id is required`)
  assert(!seenIds.has(act.id), `duplicate activity id "${act.id}"`)
  seenIds.add(act.id)
  assert(typeof act.accent === 'string' && /^#[0-9A-Fa-f]{6}$/.test(act.accent), `${prefix}.accent must be a #RRGGBB hex color`)
  assert(typeof act.badge === 'string' && act.badge.trim(), `${prefix}.badge is required`)
  assert(isHttpUrl(act.url), `${prefix}.url must be a valid http(s) URL`)

  if (act.type === 'gold-trial') continue

  assert(typeof act.title === 'string' && act.title.trim(), `${prefix}.title is required`)
  if (act.dates != null) {
    assert(Array.isArray(act.dates), `${prefix}.dates must be an array`)
  }
  if (act.startAt != null) {
    assert(isIsoDate(act.startAt), `${prefix}.startAt must be a valid ISO-8601 date string`)
  }
  if (act.endAt != null) {
    assert(isIsoDate(act.endAt), `${prefix}.endAt must be a valid ISO-8601 date string`)
  }
  if (act.startAt && act.endAt) {
    assert(Date.parse(act.endAt) > Date.parse(act.startAt), `${prefix}.endAt must be after startAt`)
  }
  if (act.countdowns != null) {
    assert(Array.isArray(act.countdowns), `${prefix}.countdowns must be an array`)
    for (const [rowIdx, row] of act.countdowns.entries()) {
      assert(typeof row.label === 'string' && row.label.trim(), `${prefix}.countdowns[${rowIdx}].label is required`)
      assert(isIsoDate(row.target), `${prefix}.countdowns[${rowIdx}].target must be a valid ISO-8601 date string`)
    }
  }
}

console.log(`Validated src/data/cnEvents.json (patch ${patch.version}, ${activities.length} activities)`)
