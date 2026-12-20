import { loops, morph } from './shapes'
import { PointerEffects } from './PointerEffects'
import { useEffect, useRef, useState } from 'react'
import './index.css'

const year = new Date().getFullYear()
const github = 'https://github.com/drjam2005'
const projects = [
  ['CounterChess', 'Networked chess', 'C', 'The board flips after every move, and pieces can randomly change roles. My team and I built the chess engine from scratch in C and connected the players through a client-server system.', '/counterchess.png'],
  ['myCanvas', 'Drawing app', 'C++', 'A work in progress built with raylib and SDL3. The project includes build options for Windows and Unix.'],
  ['Tapr', 'Rhythm game', 'C', 'Pick a song and play along to its beatmap. Tapr uses raylib for graphics and input.'],
  ['Cuber', 'Offline virtual cube', 'C++', 'I built Cuber to practice offline with the same keyboard moves I use on csTimer’s virtual cube.'],
]

function ThemeToggle() {
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark')
  function toggle() {
    const theme = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = theme
    setDark(!dark)
    try { localStorage.setItem('theme', theme) } catch { /* Storage may be disabled. */ }
  }
  return (
    <button onClick={toggle} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {dark ? <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></>
          : <path d="M20.5 14A9 9 0 0 1 10 3.5 8 8 0 0 0 20.5 14Z"/>}
      </svg>
    </button>
  )
}

function Arrow() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13"/></svg>
}

function tiltOrbit(event) {
  if (event.pointerType !== 'mouse') return
  const box = event.currentTarget.getBoundingClientRect()
  const x = (event.clientX - box.left) / box.width - .5
  const y = (event.clientY - box.top) / box.height - .5
  event.currentTarget.style.setProperty('--tilt', `rotateX(${-40*y}deg) rotateY(${40*x}deg)`)
}

function ScrollGraphic() {
  const rail = useRef(null)
  useEffect(() => {
    const el = rail.current
    const nodes = el.querySelectorAll("ellipse")
    const reduced = matchMedia("(prefers-reduced-motion: reduce)")
    const orbit = el.querySelector(".orbit")
    const project = document.getElementById("CounterChess")
    let spin = null
    let frame
    let phase = 0
    let previousTime
    function update(time = performance.now()) {
      frame = null
      const distance = document.documentElement.scrollHeight - innerHeight
      const progress = Math.max(0, Math.min(1, scrollY / Math.max(1, distance)))
      el.style.setProperty('--progress', progress)
      const { top, bottom } = project.getBoundingClientRect()
      const inside = top <= innerHeight / 2 && bottom > innerHeight / 2
      // Scroll selects the direction. Time drives the reversible 1.2s morph.
      const elapsed = Math.max(0, time - (previousTime ?? time))
      const target = inside && !reduced.matches ? 1 : 0
      phase = reduced.matches ? 0 : Math.max(0, Math.min(1, phase + (inside ? elapsed : -elapsed) / 1200))
      previousTime = phase === target ? undefined : time
      if (phase !== target) schedule()
      const chess = phase * phase * (3 - 2 * phase)
      // Freeze the idle spin and unwind it while the pawn forms.
      if (chess && spin === null) {
        orbit.style.animationPlayState = "paused"
        const matrix = new DOMMatrix(getComputedStyle(orbit).transform)
        spin = Math.atan2(matrix.b, matrix.a) * 180 / Math.PI
      } else if (!chess && spin !== null) {
        orbit.style.animationPlayState = ""
        spin = null
      }
      orbit.style.rotate = `${-(spin ?? 0) * chess}deg`
      el.style.setProperty("--chess", chess)
      morph(nodes, reduced.matches ? 0 : progress, chess)
    }
    function schedule() {
      frame ??= requestAnimationFrame(update)
    }
    const observer = new ResizeObserver(schedule)
    observer.observe(document.body)
    reduced.addEventListener("change", schedule)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    update()
    return () => {
      observer.disconnect()
      reduced.removeEventListener("change", schedule)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className="rail" ref={rail} aria-hidden="true">
      <div className="scroll-shape">
        <div className="sculpture">
          <svg className="orbit" viewBox="-180 -180 360 360" aria-hidden="true">
            {loops.map(([[x, y, rx, ry, angle]], i) => (
              <g key={i}>
                <ellipse cx={x} cy={y} rx={rx} ry={ry} transform={`rotate(${angle} ${x} ${y})`}/>
              </g>
            ))}
          </svg>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <>
      <PointerEffects/>
      <header id="top">
        <strong>drjam<span>.dev</span></strong>
        <a href={github} data-magnet><span>GitHub <Arrow/></span></a>
        <div data-magnet><ThemeToggle/></div>
      </header>
      <main onPointerMove={tiltOrbit} onPointerLeave={event => event.currentTarget.style.removeProperty("--tilt")}>
        <ScrollGraphic/>
        <section className="intro">
          <div>
            <small>Software developer</small>
            <h1>Hi, I’m <em>James.</em></h1>
            <a className="jump" href="#work">View projects <span aria-hidden="true">↓</span></a>
          </div>
        </section>
        <section aria-labelledby="stack-title" className="stack">
          <h2 id="stack-title">Core stack</h2>
          <dl>
            <dt>Low-level programming</dt>
            <dd>C, C++ <span>raylib, SDL3, CMake</span></dd>
            <dt>Backend systems</dt>
            <dd>Node.js</dd>
            <dt>Web development</dt>
            <dd>React <span>JavaScript, HTML, CSS</span></dd>
          </dl>
        </section>
        <section id="work">
          <h2>Selected work</h2>
          {projects.map(([name, type, language, description, preview], index) => (
            <div key={name} id={name}>
            <details open={Boolean(preview)}>
              <summary>
                <small>0{index + 1}</small>
                <span className="name">{name}</span>
                <span className="type">{type}</span>
                <code>{language}</code>
                <span data-magnet aria-hidden="true"><span className="plus"/></span>
              </summary>
              <div className="description">
                {preview && (
                  <img className="preview" src={preview} width="1025" height="681"
                    alt="CounterChess gameplay screenshot" loading="lazy"/>
                )}
                <p>{description}</p>
                <a href={github + '/' + name}>View {name} on GitHub <Arrow/></a>
              </div>
            </details>
            <svg className="divider" aria-hidden="true"><path/></svg>
            </div>
          ))}
        </section>
      </main>
      <footer>© {year} James <a href="#top">Back to top ↑</a></footer>
    </>
  )
}
