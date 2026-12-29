// Local tangent plane in metres, east and north positive. Time is in milliseconds.
export function localPlane({lat, lon}) {
  if (!Number.isFinite(lat) || Math.abs(lat) >= 90 || !Number.isFinite(lon) || Math.abs(lon) > 180)
    throw new RangeError('Invalid reference point')
  const east = 111320 * Math.cos(lat * Math.PI / 180)
  return {
    fromFix({timestamp, coords: {latitude, longitude, accuracy}}) {
      return {timestamp, accuracy, x: (longitude - lon) * east, y: (latitude - lat) * 111320}
    },
    toFix({x, y, timestamp, accuracy}) {
      return {timestamp, coords: {latitude: lat + y / 111320, longitude: lon + x / east, accuracy}}
    }
  }
}

// Transform sketch coordinates with a survey estimate or a provisional scale.
// A fitted model has not been approved for the live map.
export function fromSketch([px, py], {x, y, a, b}) {
  if (![px, py, x, y, a, b].every(Number.isFinite) || !Math.hypot(a, b))
    throw new RangeError('Invalid calibration')
  return {x: a * (px - x) - b * (y - py), y: b * (px - x) + a * (y - py)}
}

export function createTracker({maxAccuracy = 20, staleMs = 20000, speedLimit = 3, smoothingSeconds = 1.4} = {}) {
  if (![maxAccuracy, staleMs, speedLimit, smoothingSeconds].every(n => Number.isFinite(n) && n > 0))
    throw new RangeError('Invalid tracking settings')
  let history = [], variance = 0
  let last, estimate, clock = -Infinity
  const snapshot = (reason, accepted = false) => ({
    accepted, reason, uncertainty: Math.sqrt(variance),
    state: !last ? 'waiting' : clock - last.timestamp >= staleMs ? 'stale' : 'live',
    point: estimate ? {...estimate} : null
  })
  function advance(now) {
    if (!Number.isFinite(now) || now < clock) throw new RangeError('Clock must be monotonic')
    clock = now
  }
  return {
    reset() { history = []; variance = 0; last = estimate = undefined; clock = -Infinity },
    tick(now) { advance(now); return snapshot('tick') },
    update(sample, now) {
      advance(now)
      const {x, y, timestamp, accuracy} = sample ?? {}
      if (![x, y, timestamp, accuracy].every(Number.isFinite) || accuracy <= 0) return snapshot('invalid')
      if (timestamp > now || now - timestamp >= staleMs) return snapshot('age')
      if (last && timestamp <= last.timestamp) return snapshot('order')
      if (accuracy > maxAccuracy) return snapshot('weak')
      const restart = !last || now - last.timestamp >= staleMs
      if (restart) {
        estimate = {x, y, timestamp}
        history = []
        variance = accuracy ** 2
      } else {
        const dt = (timestamp - last.timestamp) / 1000
        // Compare consecutive raw fixes, not the lagging smoothed output.
        const allowance = speedLimit * dt + last.accuracy + accuracy
        if (Math.hypot(x - last.x, y - last.y) > allowance) return snapshot('jump')
        // Triangular time window: recent fixes carry more weight. Keep precise fixes exact.
        const windowMs = smoothingSeconds * 3000 * Math.min(3, accuracy / 4)
        history = accuracy <= 1 ? [] : history.filter(p => timestamp - p.timestamp < windowMs)
        let sx=x, sy=y, weights=1, spread=accuracy**2
        for(const p of history){
          const w=1-(timestamp-p.timestamp)/windowMs
          sx+=p.x*w
          sy+=p.y*w
          weights+=w
          spread+=(w*p.accuracy)**2
        }
        estimate={x:sx/weights,y:sy/weights,timestamp}
        variance=spread/weights**2
      }
      history.push({x,y,timestamp,accuracy})
      if(history.length>128)history.shift()
      const reason = !last ? 'initial' : restart ? 'recovered' : 'accepted'
      last = {x, y, timestamp, accuracy}
      return snapshot(reason, true)
    }
  }
}
