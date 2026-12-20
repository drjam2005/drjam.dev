import { useEffect, useRef } from 'react'

export function PointerEffects() {
  const ref = useRef(null)
  useEffect(() => {
    const query = matchMedia('(any-pointer: fine) and (prefers-reduced-motion: no-preference)')
    let stop
    function sync() {
      stop?.()
      stop = query.matches ? activate(ref.current) : undefined
    }
    sync()
    query.addEventListener('change', sync)
    return () => {
      query.removeEventListener('change', sync)
      stop?.()
    }
  }, [])
  return <canvas ref={ref} className="dots" aria-hidden="true"/>
}

function activate(canvas) {
  const ctx = canvas.getContext('2d')
  const magnets = [...document.querySelectorAll('[data-magnet]')]
  const strings = [...document.querySelectorAll('.divider')].map(svg => ({
    svg, offset: 0, velocity: 0, hit: 0,
  }))
  const orbit = document.querySelector(".orbit")
  const rings = [...orbit.querySelectorAll("ellipse")].map(node => {
    return {
      node: node.parentElement, ellipse: node,
      horizontal: { offset: 0, velocity: 0 },
      vertical: { offset: 0, velocity: 0 },
    }
  })
  let dots = []
  let cursor = null
  let frame = 0
  let lastTime = 0

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw)
  }

  function resize() {
    const scale = Math.min(devicePixelRatio, 2)
    canvas.width = innerWidth * scale
    canvas.height = innerHeight * scale
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    dots = []
    for (let x = 14; x < innerWidth; x += 28) {
      for (let y = 14; y < innerHeight; y += 28) {
        dots.push({ x, y, offset: 0, velocity: 0, angle: 0 })
      }
    }
    reset()
  }

  function move(event) {
    if (event.pointerType !== 'mouse') return reset()
    const { clientX: x, clientY: y } = event
    for (const line of strings) {
      const { left, width, top } = line.svg.getBoundingClientRect()
      if (!cursor || x < left || x > left + width) continue
      if ((cursor.y < top) !== (y < top)) {
        line.hit = x - left
        line.velocity = Math.sign(y - cursor.y) * Math.min(8, 4 + Math.abs(y - cursor.y) / 4)
      }
    }
    cursor = { x, y }
    updateMagnets()
  }

  function updateMagnets() {
    if (!cursor) return
    const { x, y } = cursor
    for (const el of magnets) {
      const rect = el.getBoundingClientRect()
      const dx = x - rect.left - rect.width / 2
      const dy = y - rect.top - rect.height / 2
      const pull = Math.max(0, 1 - Math.hypot(dx, dy) / 86) * .3
      el.firstElementChild.style.translate = `${dx * pull}px ${dy * pull}px`
    }
    schedule()
  }

  function reset() {
    cursor = null
    canvas.style.removeProperty('--cursor')
    for (const el of magnets) el.firstElementChild.style.translate = ''
    schedule()
  }

  function draw(time) {
    frame = 0
    const dt = Math.min(1, (time - lastTime) / 16.67)
    lastTime = time
    function spring(item, target, damping) {
      item.velocity = (item.velocity + (target - item.offset) * .15 * dt) * damping ** dt
      item.offset += item.velocity * dt
      if (Math.abs(item.velocity) + Math.abs(target - item.offset) > .03) schedule()
      else {
        item.offset = target
        item.velocity = 0
      }
    }

    // Map the pointer into the spinning SVG so the nearest rings follow it.
    const bounds = orbit.getBoundingClientRect()
    const nearby = cursor && cursor.x >= bounds.left && cursor.x <= bounds.right &&
      cursor.y >= bounds.top && cursor.y <= bounds.bottom
    const pointer = nearby
      ? new DOMPoint(cursor.x, cursor.y).matrixTransform(orbit.getScreenCTM().inverse())
      : null
    for (const ring of rings) {
      const dx = pointer ? pointer.x - ring.ellipse.cx.baseVal.value : 0
      const dy = pointer ? pointer.y - ring.ellipse.cy.baseVal.value : 0
      const pull = .95 * Math.max(0, 1 - Math.hypot(dx, dy) / 155) ** 2
      const { horizontal, vertical, node } = ring
      if (!pull && !horizontal.offset && !vertical.offset && !horizontal.velocity && !vertical.velocity) continue
      spring(horizontal, dx * pull, .8)
      spring(vertical, dy * pull, .8)
      node.setAttribute("transform", `translate(${horizontal.offset} ${vertical.offset})`)
    }

    for (const line of strings) {
      spring(line, 0, .86)
      const w = line.svg.clientWidth
      const x = Math.min(line.hit, w)
      line.svg.firstElementChild.setAttribute('d',
        `M0 0 Q${x * .65} 0 ${x} ${line.offset} Q${x + (w-x)*.35} 0 ${w} 0`)
    }
    if (cursor) canvas.style.setProperty('--cursor', `${cursor.x}px ${cursor.y}px`)
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    ctx.beginPath()
    for (const dot of dots) {
      const dx = dot.x - cursor?.x
      const dy = dot.y - cursor?.y
      const distance = cursor ? Math.hypot(dx, dy) : Infinity
      if (distance < 110) dot.angle = Math.atan2(dy, dx)
      spring(dot, 25 * Math.max(0, 1 - distance / 110) ** 2, .73)
      const x = dot.x + dot.offset * Math.cos(dot.angle)
      const y = dot.y + dot.offset * Math.sin(dot.angle)
      ctx.moveTo(x + 1, y)
      ctx.arc(x, y, 1, 0, Math.PI * 2)
    }
    ctx.fill()
  }

  const events = [
    [window, 'resize', resize], [window, 'blur', reset], [window, 'scroll', updateMagnets],
    [window, 'pointermove', move], [document.documentElement, 'pointerleave', reset],
  ]
  resize()
  for (const [target, name, handler] of events) target.addEventListener(name, handler)
  return () => {
    for (const [target, name, handler] of events) target.removeEventListener(name, handler)
    reset()
    cancelAnimationFrame(frame)
    for (const { node } of rings) node.removeAttribute("transform")
    canvas.width = 0
    for (const { svg } of strings) svg.firstElementChild.removeAttribute('d')
  }
}
