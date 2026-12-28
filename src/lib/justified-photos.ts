export type JustifiedRow = {
  start: number
  end: number
  height: number
  widths: number[]
}

export function justifyPhotos(
  ratios: number[],
  width: number,
  gap: number,
  frame: number,
  viewport: number,
): JustifiedRow[] {
  const count = ratios.length
  if (!count || width <= 0) return []

  const mobile = viewport < 640
  const tablet = viewport >= 640 && viewport < 1024
  const target = mobile ? Math.min(230, Math.max(160, width * 0.58)) : tablet ? 250 : 270
  const minHeight = mobile ? 125 : tablet ? 160 : 180
  const maxHeight = mobile ? 340 : tablet ? 400 : 420
  const maxItems = mobile ? 3 : tablet ? 4 : 5

  const costs = new Array<number>(count + 1).fill(Infinity)
  const choices = new Array<JustifiedRow | undefined>(count)
  costs[count] = 0

  for (let start = count - 1; start >= 0; start--) {
    let sum = 0
    for (let end = start + 1; end <= Math.min(count, start + maxItems); end++) {
      sum += ratios[end - 1]
      const items = end - start
      let height = (width - gap * (items - 1) - frame * items) / sum
      if (height <= 0) continue

      let cost: number
      if (end === count && height > target * 1.3) {
        height = target
        const used = height * sum + frame * items + gap * (items - 1)
        cost = 0.12 + 0.25 * (1 - used / width)
      } else {
        const difference = Math.log(height / target)
        cost = difference * difference
        if (height < minHeight) cost += 1 + 4 * ((minHeight - height) / minHeight)
        if (height > maxHeight) cost += 2 + 4 * ((height - maxHeight) / maxHeight)
      }

      const total = cost * items + costs[end]
      if (total < costs[start]) {
        costs[start] = total
        choices[start] = {
          start,
          end,
          height: height + frame,
          widths: ratios.slice(start, end).map((ratio) => ratio * height + frame),
        }
      }
    }
  }

  const rows: JustifiedRow[] = []
  for (let start = 0; start < count; ) {
    const row = choices[start]
    if (!row) return []
    rows.push(row)
    start = row.end
  }
  return rows
}
