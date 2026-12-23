import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Pause, Play } from '@phosphor-icons/react'
import { prefersReducedMotion } from '../../hooks/useMotion'

/* An example home over 24 hours: 3.6 kW peak solar and a 15 kWh battery. */
const STEP = 0.25
const CAPACITY = 15
const HOURS_PER_SECOND = 1.1
const GROUND = 430

const bell = (hour, centre, width) => Math.exp(-(((hour - centre) / width) ** 2) / 2)
const solarAt = (hour) => 3.6 * Math.max(0, Math.sin((Math.PI * (hour - 6)) / 12))
const loadAt = (hour) => 0.4 + 0.8 * bell(hour, 7, 1.1) + 0.3 * bell(hour, 13, 3) + 1.7 * bell(hour, 20, 1.8)

const CHARGE = (() => {
  const levels = Array(24 / STEP).fill(0)
  let stored = CAPACITY / 2
  // Run a few days so the start of the day matches the end of the one before.
  for (let i = 0; i < levels.length * 4; i += 1) {
    const hour = (i % levels.length) * STEP
    levels[i % levels.length] = stored
    stored = Math.min(CAPACITY, Math.max(0, stored + (solarAt(hour) - loadAt(hour)) * STEP))
  }
  return levels
})()

function readingAt(hour) {
  const position = hour / STEP
  const index = Math.floor(position) % CHARGE.length
  const next = CHARGE[(index + 1) % CHARGE.length]
  const stored = CHARGE[index] + (next - CHARGE[index]) * (position % 1)
  const solar = solarAt(hour)
  const load = loadAt(hour)
  const full = stored > CAPACITY - 0.05 && solar > load
  return { solar, load, charge: stored / CAPACITY, battery: full ? 0 : solar - load, full }
}

const mix = (a, b, t) => `rgb(${a.map((channel, i) => Math.round(channel + (b[i] - channel) * t)).join(' ')})`
const clamp = (value) => Math.min(1, Math.max(0, value))

function clock(hour) {
  const minutes = Math.floor(hour * 4) * 15
  const h = Math.floor(minutes / 60) % 24
  return `${h % 12 || 12}:${String(minutes % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
}

// Panels laid over the sloping roof: 7 across, 2 up.
const ROOF_PANELS = (() => {
  const point = (u, v) => {
    const left = 338 + 62 * v
    const right = 682 - 62 * v
    return `${(left + (right - left) * u).toFixed(1)},${(244 - 74 * v).toFixed(1)}`
  }
  const panels = []
  for (let row = 0; row < 2; row += 1) {
    for (let col = 0; col < 7; col += 1) {
      const [u0, u1] = [col / 7 + 0.006, (col + 1) / 7 - 0.006]
      const [v0, v1] = [row / 2 + 0.03, (row + 1) / 2 - 0.03]
      panels.push({
        id: `${row}-${col}`,
        order: col / 6,
        points: `${point(u0, v0)} ${point(u1, v0)} ${point(u1, v1)} ${point(u0, v1)}`,
      })
    }
  }
  return panels
})()

const STARS = [
  [90, 70], [170, 140], [265, 60], [350, 110], [440, 45], [545, 95], [640, 40], [735, 115],
  [820, 60], [905, 130], [985, 50], [1070, 105], [1140, 65], [60, 190], [1120, 190], [230, 200],
]

function Turbine({ x, height, scale }) {
  return (
    <g transform={`translate(${x} ${GROUND - height})`} className="fill-white/85">
      <path d={`M-2.5 0 L-5 ${height} H5 L2.5 0 Z`} />
      <g transform={`scale(${scale})`}>
        <g className="turbine-blades">
          {[0, 120, 240].map((angle) => (
            <path key={angle} d="M0 0 C7 -12 5 -44 0 -58 C-3 -44 -4 -12 0 0 Z" transform={`rotate(${angle})`} />
          ))}
        </g>
        <circle r="5" />
      </g>
    </g>
  )
}

/** A wire with pulses that move at the speed of the power in it. */
function Wire({ d, power, offset, className }) {
  const active = Math.abs(power) > 0.03
  return (
    <>
      <path d={d} fill="none" className="stroke-brand-deep/35" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d={d}
        fill="none"
        className={className}
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="1 17"
        strokeDashoffset={-offset}
        opacity={active ? 1 : 0}
      />
    </>
  )
}

function Scene({ hour, reading, flow }) {
  const { solar, load, charge, battery } = reading
  const day = clamp(solar / 1.5)
  const twilight = bell(hour, 6.2, 0.9) + bell(hour, 17.8, 0.9)
  const skyTop = mix([10, 32, 52], [72, 158, 214], day)
  const skyLow = mix(
    [24, 62, 84],
    twilight > 0.05 ? [Math.round(190 + 60 * clamp(twilight)), 205, Math.round(225 - 90 * clamp(twilight))] : [190, 224, 243],
    clamp(day + twilight * 0.8),
  )
  const angle = (Math.PI * (hour - 6)) / 12
  const sun = { x: 600 - 470 * Math.cos(angle), y: GROUND + 20 - 345 * Math.sin(angle) }
  const moon = { x: 600 + 470 * Math.cos(angle), y: GROUND + 20 + 345 * Math.sin(angle) }
  const lights = clamp((1.4 - solar) / 1.4)
  const glint = clamp((hour - 6) / 12)
  const ground = mix([19, 58, 42], [96, 164, 88], day)

  return (
    <svg
      viewBox="0 0 1200 520"
      preserveAspectRatio="xMidYMax slice"
      className="block h-[280px] w-full sm:h-[420px] lg:h-[500px]"
      role="img"
      aria-label="Animated drawing of a house with solar panels, a hybrid inverter and a battery, through a day and a night"
    >
      <defs>
        <linearGradient id="solar-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={skyTop} />
          <stop offset="0.85" stopColor={skyLow} />
        </linearGradient>
        <radialGradient id="solar-glow">
          <stop offset="0" stopColor="#ffd769" stopOpacity="0.85" />
          <stop offset="0.35" stopColor="#ffd769" stopOpacity="0.3" />
          <stop offset="1" stopColor="#ffd769" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="1200" height="520" fill="url(#solar-sky)" />
      <g className="fill-white" opacity={clamp(1 - day * 1.6 - twilight * 0.4)}>
        {STARS.map(([x, y], index) => (
          <circle key={x} cx={x} cy={y} r={index % 3 ? 1.6 : 2.4} className="star" style={{ animationDelay: `${index * -0.7}s` }} />
        ))}
      </g>

      <circle cx={moon.x} cy={moon.y} r="24" fill="#eef3f4" />
      <g transform={`translate(${sun.x} ${sun.y})`}>
        <circle r="190" fill="url(#solar-glow)" />
        <g className="sun-rays stroke-gold-soft" strokeWidth="4" strokeLinecap="round">
          {Array.from({ length: 12 }, (_, index) => (
            <path key={index} d="M0 -56 V-70" transform={`rotate(${index * 30})`} />
          ))}
        </g>
        <circle r="42" className="fill-gold" />
      </g>

      <g className="fill-white" opacity={0.25 + day * 0.65}>
        <path className="cloud-slow" d="M120 170h120a22 22 0 0 0 0-44 34 34 0 0 0-62-12 26 26 0 0 0-46 14 21 21 0 0 0-12 42Z" />
        <path className="cloud-fast" d="M860 120h92a17 17 0 0 0 0-34 26 26 0 0 0-48-9 20 20 0 0 0-35 11 16 16 0 0 0-9 32Z" />
      </g>

      <path d="M0 400 C180 350 330 380 520 396 S900 350 1200 392 V520 H0Z" fill={mix([15, 48, 38], [130, 188, 120], day)} />
      <Turbine x={190} height={190} scale={1.15} />
      <Turbine x={1010} height={150} scale={0.9} />
      <rect y={GROUND} width="1200" height="90" fill={ground} />

      {/* House */}
      <rect x="352" y="240" width="316" height={GROUND - 240} fill={mix([120, 138, 140], [255, 255, 255], day)} />
      <polygon points="318,252 390,158 630,158 702,252" className="fill-brand-deep" />
      {ROOF_PANELS.map((panel) => {
        const shine = day * bell(panel.order, glint, 0.16)
        return (
          <polygon
            key={panel.id}
            points={panel.points}
            fill={mix([21, 52, 92], [255, 217, 120], shine * 0.75)}
            stroke="#c9d8e4"
            strokeWidth="1.4"
          />
        )
      })}
      {[384, 566].map((x) => (
        <g key={x}>
          <rect x={x - 14} y="284" width="98" height="74" fill="#ffd366" opacity={lights * 0.25} rx="6" />
          <rect x={x} y="296" width="70" height="50" rx="2" fill={mix([112, 152, 176], [255, 209, 98], lights)} />
          <path d={`M${x + 35} 296v50M${x} 321h70`} className="stroke-white" strokeWidth="3" />
        </g>
      ))}
      <rect x="484" y="330" width="52" height={GROUND - 330} className="fill-brand" />
      <circle cx="526" cy="384" r="3" className="fill-gold" />

      {/* Equipment room */}
      <rect x="668" y="300" width="214" height={GROUND - 300} fill={mix([92, 112, 112], [236, 243, 238], day)} />
      <rect x="662" y="290" width="226" height="12" className="fill-brand-deep" />

      <Wire d="M676 212 H720 V322" power={solar} offset={flow.solar} className="stroke-gold" />
      <Wire d="M700 352 H634" power={load} offset={flow.load} className="stroke-gold" />
      <Wire d="M746 352 H800" power={battery} offset={flow.battery} className="stroke-gold" />

      <rect x="698" y="320" width="50" height="66" rx="5" className="fill-white stroke-line-strong" strokeWidth="1.5" />
      <rect x="706" y="329" width="34" height="20" rx="2" className="fill-brand-deep" />
      <path d="M711 341l5-6 5 4 5-7 8 6" fill="none" className="stroke-gold" strokeWidth="2" />
      <circle cx="723" cy="370" r="4" className="led fill-success" />

      <rect x="800" y="314" width="66" height="112" rx="5" className="fill-brand-deep" />
      {[0, 1, 2, 3].map((slot) => {
        const level = clamp(charge * 4 - slot)
        return (
          <g key={slot} transform={`translate(807 ${398 - slot * 26})`}>
            <rect width="52" height="21" rx="2.5" className="fill-night-line" />
            <rect width={52 * level} height="21" rx="2.5" className="fill-gold" />
          </g>
        )
      })}
    </svg>
  )
}

function Part({ title, guide, status, value, children }) {
  return (
    <article className="border-t border-line pt-5 md:border-l md:border-t-0 md:pl-7 md:pt-0 md:first:border-l-0 md:first:pl-0">
      <h3 className="text-[22px] leading-tight">{title}</h3>
      <p className="mt-2 flex items-baseline gap-2">
        <span className="font-display text-[30px] font-extrabold leading-none tracking-[-0.02em] text-brand tnum">{value}</span>
        <span className="text-small text-body">{status}</span>
      </p>
      <p className="mt-3 text-[15px] leading-relaxed text-body">{children}</p>
      <Link to={`/technical-guidance#${guide}`} className="text-link mt-3 inline-block text-[15px]">
        How to size it
      </Link>
    </article>
  )
}

/** A home over one day: drag the time, or let it play. */
export function SolarDay() {
  const rootRef = useRef(null)
  const hourRef = useRef(9)
  const flowRef = useRef({ solar: 0, load: 0, battery: 0 })
  const [hour, setHour] = useState(9)
  const [playing, setPlaying] = useState(() => !prefersReducedMotion())
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.15 })
    observer.observe(rootRef.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!playing || !inView) return undefined
    let frame
    let last = performance.now()
    const step = (now) => {
      const seconds = Math.min((now - last) / 1000, 0.1)
      last = now
      hourRef.current = (hourRef.current + seconds * HOURS_PER_SECOND) % 24
      const reading = readingAt(hourRef.current)
      const speed = (power) => Math.sign(power) * (14 + Math.abs(power) * 26) * seconds
      const flow = flowRef.current
      flowRef.current = {
        solar: flow.solar + speed(reading.solar),
        load: flow.load + speed(reading.load),
        battery: flow.battery + speed(reading.battery),
      }
      setHour(hourRef.current)
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [playing, inView])

  const reading = readingAt(hour)
  const batteryStatus = reading.full ? 'full' : reading.battery > 0.03 ? 'charging' : 'powering the home'

  return (
    <div ref={rootRef}>
      <div className="overflow-hidden rounded-panel">
        <Scene hour={hour} reading={reading} flow={flowRef.current} />
        <div className="flex items-center gap-4 bg-night px-4 py-3 text-white sm:gap-6 sm:px-6">
          <button
            type="button"
            onClick={() => setPlaying((value) => !value)}
            aria-label={playing ? 'Pause the day' : 'Play the day'}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold text-brand-deep hover:bg-gold-soft"
          >
            {playing ? <Pause size={18} weight="fill" /> : <Play size={18} weight="fill" />}
          </button>
          <span className="w-[86px] shrink-0 font-display text-[19px] font-bold tnum">{clock(hour)}</span>
          <input
            type="range"
            min="0"
            max="24"
            step="any"
            value={hour}
            onChange={(event) => {
              setPlaying(false)
              hourRef.current = Number(event.target.value) % 24
              setHour(hourRef.current)
            }}
            onKeyDown={(event) => {
              const move = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key]
              if (!move) return
              event.preventDefault()
              setPlaying(false)
              hourRef.current = (hourRef.current + move + 24) % 24
              setHour(hourRef.current)
            }}
            aria-label="Time of day"
            aria-valuetext={clock(hour)}
            className="range range-dark"
            style={{ '--range-fill': hour / 24 }}
          />
        </div>
      </div>

      <div className="mt-9 grid gap-7 md:grid-cols-3 md:gap-7">
        <Part title="Solar panels" guide="solar-panels" value={`${reading.solar.toFixed(1)} kW`} status={reading.solar > 0.03 ? 'coming in' : 'until sunrise'}>
          Roof and ground-mounted panels, sized to your daily power usage and the space you have.
        </Part>
        <Part title="Hybrid inverters" guide="hybrid-inverters" value={`${reading.load.toFixed(1)} kW`} status="going to the home">
          One unit that manages solar, battery and grid or generator power.
        </Part>
        <Part title="Battery storage systems" guide="battery-storage" value={`${Math.round(reading.charge * 100)}%`} status={batteryStatus}>
          Stored energy for the night and for outages, including high voltage systems with monitoring.
        </Part>
      </div>
      <p className="mt-6 text-caption text-muted">Figures are for an example home with a {CAPACITY} kWh battery.</p>
    </div>
  )
}
