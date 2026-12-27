import {createTracker} from './position.mjs'

// Deterministic synthetic readings. Ground truth is kept separate from the tracker.
export function* simulate(points, {seed = 1, speed = 1.25, intervalMs = 1000, noise = 4,
  pauseMs = 10000, arrivalMs = 0, events = {}} = {}) {
  if (!points.length || !points.every(p => Number.isFinite(p.x) && Number.isFinite(p.y)) ||
      !Number.isInteger(seed) || ![speed, intervalMs].every(v => Number.isFinite(v) && v > 0) ||
      ![noise, pauseMs, arrivalMs].every(v => Number.isFinite(v) && v >= 0)) throw new RangeError('Invalid scenario')
  function jitter() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return noise * (2 * seed / 4294967296 - 1)
  }
  const lengths = [0]
  for (let i = 1; i < points.length; i++) {
    lengths.push(lengths[i-1] + Math.hypot(points[i].x - points[i-1].x, points[i].y - points[i-1].y))
  }
  const distance = lengths.at(-1)
  const end = Math.ceil((pauseMs + arrivalMs + distance / speed * 1000) / intervalMs)
  if (end > 100000) throw new RangeError('Scenario too long')
  let segment = 0
  for (let i = 0; i <= end; i++) {
    const now = i * intervalMs
    const travel = Math.min(distance, Math.max(0, now - pauseMs) * speed / 1000)
    while (segment + 1 < points.length && lengths[segment+1] <= travel) segment++
    const a = points[segment], b = points[segment+1] ?? a
    const t = segment === points.length-1 ? 0 : (travel - lengths[segment]) / (lengths[segment+1] - lengths[segment])
    const truth = {x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y)}
    const fault = events[i] ?? {}
    const reading = {timestamp: now - (fault.delayMs ?? 0), accuracy: fault.accuracy ?? Math.max(1, noise),
      x: truth.x + jitter() + (fault.dx ?? 0), y: truth.y + jitter() + (fault.dy ?? 0)}
    yield {now, truth, segment, sample: fault.drop ? null : reading}
  }
}

export function evaluate(frames, tracker = createTracker()) {
  let count = 0, compared = 0, raw = 0, processed = 0, stale = 0, missing = 0
  const rejected = {}
  for (const {now, truth, sample} of frames) {
    count++
    const result = sample ? tracker.update(sample, now) : tracker.tick(now)
    if (result.state === 'stale') stale++
    if (!sample) { missing++; continue }
    if (!result.accepted) rejected[result.reason] = (rejected[result.reason] ?? 0) + 1
    // Compare both streams on identical timestamps, including held live estimates.
    if (result.state !== 'live' || ![sample.x, sample.y].every(Number.isFinite)) continue
    compared++
    for (const point of [sample, result.point]) {
      const squared = (point.x - truth.x)**2 + (point.y - truth.y)**2
      if (point === sample) raw += squared
      else processed += squared
    }
  }
  const rms = sum => compared ? Math.sqrt(sum / compared) : null
  return {count, compared, missing, stale, rejected, rawRMSE: rms(raw), processedRMSE: rms(processed)}
}
