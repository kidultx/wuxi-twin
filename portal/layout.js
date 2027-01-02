// Each red/green dot remains on its WGS84 anchor. Only the illustration and its name
// may move. The small search below finds enough space for both in tight clusters.
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const rect = (cx, cy, w, h) => ({
  cx,
  cy,
  w,
  h,
  x0: cx - w / 2,
  x1: cx + w / 2,
  y0: cy - h / 2,
  y1: cy + h / 2
})
const overlap = (a, b, pad = 0) =>
  Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) + pad) *
  Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) + pad)
export function layout(points, width, height, obstacles, scale) {
  const small = width < 600 || height < 520
  const compact = width < 700 && height < 610
  const max = small ? 128 : 216
  const size = clamp(
    Math.min(width * (small ? 0.224 : 0.184), height * (compact ? 0.158 : 0.185)) * scale,
    56,
    max
  )
  const type = clamp(size * 0.108, small ? 11.5 : 13, small ? 14 : 17)
  const labelH = type * 1.24 + (small ? 7 : 10)
  const iconH = size * 0.6415,
    gap = small ? 9 : 12,
    space = small ? 6 : 10
  const h = iconH + labelH - size * 0.047
  const allowed = points.filter((p) => p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height)
  const dots = allowed.map((p) => rect(p.x, p.y, small ? 13 : 18, small ? 13 : 18))
  let beam = [{ list: [], cost: 0 }]
  for (const p of allowed.sort((a, b) => a.y - b.y)) {
    const w = Math.max(size, p.chars * type * 1.09 + (small ? 19 : 32))
    const samples = []
    const offsets = [0, -0.22, 0.22, -0.43, 0.43, -0.65, 0.65, -0.88, 0.88, -1.16, 1.16]
    // Leave room for both canal landmarks when their dots are only a few pixels apart.
    if (small) offsets.push(-1.48, 1.48, -1.8, 1.8)
    for (const step of offsets) {
      const x = clamp(p.x + step * w, w * 0.5 + space, width - w * 0.5 - space)
      for (const lift of [0, 0.23, 0.52, 0.85]) {
        samples.push([x, p.y - gap - h * (0.5 + lift), 0])
      }
      if (Math.abs(step) >= 0.6) {
        samples.push([x, p.y - h * 0.2, 0.8])
        samples.push([x, p.y + 0.25 * h, 1.9])
      }
      samples.push([x, p.y + gap + 0.5 * h, 1.68])
    }
    const candidates = []
    for (const [x, t, extra] of samples) {
      const y = clamp(t, h * 0.5 + space, height - h * 0.5 - space)
      const box = rect(x, y, w, h)
      const dx = (x - p.x) / w,
        dy = (y - p.y + gap + h * 0.5) / h
      // A near-vertical, short line reads best. Allow a marker on the other
      // side of its dot if keeping it above would cover another name or pin.
      let cost = extra + dx * dx * 2.4 + Math.abs(dx) * 0.23 + Math.abs(dy) * 0.87 + Math.abs(y - t) / h
      const label = rect(x, box.y1 - labelH / 2, Math.min(w, p.chars * type * 1.09 + 16), labelH)
      for (const busy of obstacles) {
        cost += overlap(box, busy, 6) * 1.25 + overlap(label, busy) * 20
      }
      for (const dot of dots) {
        const hit = overlap(box, dot, 0.5)
        if (hit) cost += 10000 + hit * 20
      }
      candidates.push({ ...box, label, cost, id: p.id, x: p.x, y: p.y })
    }
    const next = []
    for (const item of beam) {
      for (const choice of candidates) {
        let cost = item.cost + choice.cost
        for (const b of item.list) {
          cost += overlap(b, choice, space) * 0.07 + overlap(b, choice) * 1.05
          // The middle of a name must stay tappable even when illustrations crowd together.
          if (small && Math.abs(b.cx - choice.cx) < w && Math.abs(b.cy - choice.cy) < h)
            cost += 12 * (overlap(b.label, choice) + overlap(b, choice.label))
          // Keep the placards in geographic left-to-right order within a row.
          if (Math.abs(b.y - choice.y) < h * 0.46 && (b.cx - choice.cx) * (b.x - choice.x) < 0) cost += 3
        }
        next.push({ cost, choice, item })
      }
    }
    next.sort((a, b) => a.cost - b.cost)
    beam = next
      .slice(0, allowed.length > 10 ? 64 : 32)
      .map(({ cost, item, choice }) => ({ cost, list: [...item.list, choice] }))
  }
  return { size, type, labelH, boxes: beam[0].list }
}
