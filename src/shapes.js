const count = 112

// Each loop follows the same index through every silhouette.
export const loops = Array.from({ length: count }, (_, i) => {
  const t = i * 2 * Math.PI / count
  const degrees = i * 360 / count
  const c = Math.cos(t)
  const s = Math.sin(t)
  const radius = 94 + 15 * Math.sin(3 * t)
  const flower = 91 + 39 * Math.cos(5 * t)
  const square = 106 / (c ** 6 + s ** 6) ** (1 / 6)
  const knot = 94 + 39 * Math.cos(3 * t)
  // Center, radii and rotation in SVG coordinates.
  return [
    [radius*c, radius*s, 73, 34, degrees*2.5],
    [flower*c, flower*s, 39, 23, degrees],
    [square*c, square*s, 27, 27, degrees],
    [knot*Math.cos(2*t), knot*Math.sin(2*t), 32 + 9*Math.sin(3*t), 23, degrees*2],
  ]
})

export function morph(nodes, progress) {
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
      return value + blend * (j === 4 ? delta - 180*Math.round(delta/180) : delta)
    })
    const node = nodes[i]
    node.setAttribute('cx', x)
    node.setAttribute('cy', y)
    node.setAttribute('rx', rx)
    node.setAttribute('ry', ry)
    node.setAttribute('transform', `rotate(${angle} ${x} ${y})`)
  })
}
