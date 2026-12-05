import { useMemo, useState, useEffect } from 'react'
import cnEvents from '../data/cnEvents.json'
import goldTrialData from '../data/goldTrial'
import { useGoldTrial } from './useGoldTrial'

// Parse an ISO-8601 timestamp into a Date, returning null for empty/invalid inputs.
function parseDate(value) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

// Compute remaining time ratio (0..1) between start and end boundaries for progress display.
function computeRemainingRatio(startVal, endVal, now) {
  const start = parseDate(startVal)
  const end = parseDate(endVal)
  if (!start || !end) return null
  const total = end.getTime() - start.getTime()
  if (total <= 0) return null
  const remaining = end.getTime() - now
  return Math.max(0, Math.min(1, remaining / total))
}

// Infer the next major patch release target for activities ending before next-patch maintenance.
function getNextPatchTarget(list) {
  const nextPatch = list.find(item => item.id === 'next-patch')
  const target = nextPatch?.countdowns?.[0]?.target ?? nextPatch?.endAt ?? null
  return parseDate(target)
}

function endsAtNextPatchMaintenance(activity) {
  return Array.isArray(activity.dates)
    && activity.dates.some(line => /版本维护开始前|维护开始前/.test(line))
}

// Build countdown rows from either explicit countdown definitions or startAt/endAt bounds.
function buildRows(activity, now, effectiveEndAt, inferredDaysOnly) {
  if (Array.isArray(activity.countdowns)) {
    return activity.countdowns
      .map(row => {
        const target = parseDate(row.target)
        if (!target) return null
        return {
          label: row.label,
          target,
          expired: row.expired ?? '已结束',
          daysOnly: Boolean(row.daysOnly),
        }
      })
      .filter(Boolean)
  }

  const rows = []
  const startAt = parseDate(activity.startAt)
  const endAt = parseDate(effectiveEndAt)
  const daysOnly = Boolean(activity.daysOnly || inferredDaysOnly)

  if (startAt && startAt.getTime() > now) {
    rows.push({
      label: '距开始',
      target: startAt,
      expired: '已开始',
      daysOnly,
    })
  }
  if (endAt) {
    rows.push({
      label: '距结束',
      target: endAt,
      expired: '已结束',
      daysOnly,
    })
  }
  return rows
}

// Determine whether a configured activity has passed its end boundary and should be hidden.
function isExpired(activity, rows, now, effectiveEndAt) {
  if (activity.autoHide === false) return false
  const endAt = parseDate(effectiveEndAt)
  if (endAt) return endAt.getTime() <= now
  if (Array.isArray(activity.countdowns) && rows.length > 0) {
    return rows.every(row => row.target.getTime() <= now)
  }
  return false
}

// Primary remaining milliseconds used to sort activity cards (soonest deadline first).
function getRemainingMs(rows, effectiveEndAt, now) {
  const nextRow = rows?.find(row => row.target.getTime() > now)
  if (nextRow) return nextRow.target.getTime() - now
  const endAt = parseDate(effectiveEndAt)
  if (endAt && endAt.getTime() > now) return endAt.getTime() - now
  return Number.POSITIVE_INFINITY
}

// Find the next upcoming transition timestamp so open tabs auto-refresh on stage boundaries.
function nextTransitionMs(activities, now) {
  let earliest = Infinity
  for (const act of activities) {
    if (act.type === 'gold-trial') continue
    const candidates = [
      parseDate(act.startAt),
      parseDate(act.endAt),
      ...(Array.isArray(act.countdowns) ? act.countdowns.map(r => parseDate(r.target)) : []),
    ]
    for (const dt of candidates) {
      if (!dt) continue
      const delta = dt.getTime() - now
      if (delta > 0 && delta < earliest) earliest = delta
    }
  }
  return Number.isFinite(earliest) ? earliest : null
}

// Maximum safe delay for setTimeout (2^31 - 1 ms, ~24.8 days).
const MAX_TIMEOUT_MS = 2147483647

export function useCnEvents() {
  const goldTrial = useGoldTrial()
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const delay = nextTransitionMs(cnEvents.activities ?? [], now)
    if (delay === null) return undefined
    const timer = setTimeout(
      () => setNow(Date.now()),
      Math.min(delay + 1000, MAX_TIMEOUT_MS),
    )
    return () => clearTimeout(timer)
  }, [now])

  const { activities, nextPatch } = useMemo(() => {
    const list = cnEvents.activities ?? []
    const nextPatchTarget = getNextPatchTarget(list)
    const resolved = []
    let resolvedNextPatch = null

    for (let index = 0; index < list.length; index++) {
      const item = list[index]
      if (item.type === 'gold-trial') {
        resolved.push({
          id: item.id ?? 'gold-trial',
          accent: item.accent ?? '#FFAB76',
          badge: item.badge ?? '运营活动',
          title: goldTrial.title,
          subtitle: goldTrial.subtitle,
          dates: goldTrial.dates,
          rows: goldTrial.rows,
          remainingRatio: computeRemainingRatio(goldTrialData.challengeStart, goldTrialData.registrationEnd, now),
          remainingMs: getRemainingMs(goldTrial.rows, goldTrialData.registrationEnd, now),
          orderIndex: index,
          url: item.url,
        })
        continue
      }

      const inferredNextPatch = !item.endAt && nextPatchTarget && endsAtNextPatchMaintenance(item)
      const effectiveEndAt = item.endAt ?? (inferredNextPatch ? nextPatchTarget : null)
      const rows = buildRows(item, now, effectiveEndAt, inferredNextPatch)
      if (isExpired(item, rows, now, effectiveEndAt)) continue

      const entry = {
        id: item.id,
        accent: item.accent,
        badge: item.badge,
        title: item.title,
        subtitle: item.subtitle,
        dates: item.dates ?? [],
        rows,
        remainingRatio: computeRemainingRatio(item.startAt, effectiveEndAt, now),
        remainingMs: getRemainingMs(rows, effectiveEndAt, now),
        orderIndex: index,
        url: item.url,
      }

      if (item.id === 'next-patch') {
        resolvedNextPatch = entry
        continue
      }

      resolved.push(entry)
    }

    // Automatically sort by remaining time ascending (most urgent deadline first), keeping source order on ties
    resolved.sort((a, b) => (a.remainingMs - b.remainingMs) || (a.orderIndex - b.orderIndex))
    return { activities: resolved, nextPatch: resolvedNextPatch }
  }, [goldTrial, now])

  return {
    updatedAt: cnEvents.updatedAt,
    patch: cnEvents.patch,
    nextPatch,
    activities,
  }
}
