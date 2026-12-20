const count = 112

// Place the visible rings at the edges of the collar and foot.
const profile = [
  [-53, 27], [-47, 43], [-41, 54], [-34, 51], [-29, 32],
  [-21, 28], [-8, 26], [6, 26], [21, 29], [36, 34],
  [50, 42], [63, 53], [75, 67], [84, 77], [92, 79],
  [99, 74], [108, 90], [119, 98], [132, 100], [143, 100],
]

const pawn = Array.from({ length: count }, (_, i) => {
  if (i < 36) {
    const y = -151 + i * 2.75
    const r = Math.sqrt(53 ** 2 - (y + 99) ** 2)
    return [0, y, r, r * .19, 0]
  }
  const j = Math.floor((i - 36) / 4)
  const [a, r] = profile[j]
  const [b, s] = profile[j + 1]
  const f = (i % 4) / (i >= count - 4 ? 3 : 4)
  const width = r + (s - r) * f
  return [0, a + (b - a) * f, width, width * .15, 0]
})

// Each loop follows the same index through every silhouette.
export const loops = Array.from({ length: count }, (_, i) => {
  const t = i * 2 * Math.PI / count
  const degrees = i * 360 / count
  const c = Math.cos(t)
  const s = Math.sin(t)
  const radius = 94 + 15 * Math.sin(3 * t)
  const flower = 91 + 39 * Math.cos(5 * t)
  const square = 106 / (c ** 6 + s ** 6) ** (1 / 6)
  // Center, radii and rotation in SVG coordinates.
  return [
    [radius*c, radius*s, 73, 34, degrees*2.5],
    [flower*c, flower*s, 39, 23, degrees],
    [square*c, square*s, 27, 27, degrees],
    [107*c, 107*s, 46, 19, degrees + 32],
  ]
})

export function morph(nodes, progress, chess = 0) {
  const phase = progress * 3
  const stage = Math.min(2, Math.floor(phase))
  const f = phase - stage
  const blend = f*f*(3 - 2*f)
  loops.forEach((shapes, i) => {
    const from = shapes[stage]
    const to = shapes[stage + 1]
    const [x, y, rx, ry, angle] = from.map((value, j) => {
      const delta = to[j] - value
      // Ellipses repeat every half turn. Take the shortest path.
      const current = value + blend * (j === 4 ? delta - 180*Math.round(delta/180) : delta)
      const change = pawn[i][j] - current
      return current + chess * (j === 4 ? change - 180*Math.round(change/180) : change)
    })
    const node = nodes[i]
    // Keep one in four contours as the pawn settles.
    node.style.opacity = i % 4 === 0 || i === count - 1 ? 1 : 1 - chess
    node.setAttribute('cx', x)
    node.setAttribute('cy', y)
    node.setAttribute('rx', rx)
    node.setAttribute('ry', ry)
    node.setAttribute('transform', `rotate(${angle} ${x} ${y})`)
  })
}
