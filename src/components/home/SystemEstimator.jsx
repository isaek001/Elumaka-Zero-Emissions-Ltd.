import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../ui/Button'
import { useTweenedNumber } from '../../hooks/useMotion'
import { PANEL_WATTS, estimateSystem } from '../../lib/sizing'

const MIN = 2
const MAX = 60
const MODULE_KWH = 5

/** One solar panel, drawn as cells so the count can be read at a glance. */
function PanelTile({ index }) {
  return (
    <svg viewBox="0 0 22 32" className="tile-in h-8 w-[22px]" style={{ '--i': index % 8 }} aria-hidden="true">
      <rect width="22" height="32" rx="1.5" className="fill-info" />
      <path d="M7.5 0v32M14.5 0v32M0 8h22M0 16h22M0 24h22" className="stroke-white/45" strokeWidth="0.8" />
    </svg>
  )
}

function BatteryTile({ index }) {
  return (
    <span style={{ '--i': index % 8 }} className="tile-in flex h-3.5 w-20 items-center justify-end rounded-[3px] bg-night pr-1.5" aria-hidden="true">
      <span className="h-1.5 w-1.5 rounded-full bg-gold" />
    </span>
  )
}

export function SystemEstimator() {
  const [usage, setUsage] = useState(12)
  const { panelKw, panelCount, batteryKwh } = estimateSystem(usage)
  const modules = Math.ceil(batteryKwh / MODULE_KWH)
  const shownKw = useTweenedNumber(panelKw, 350)
  const shownKwh = useTweenedNumber(batteryKwh, 350)

  return (
    <section
      aria-labelledby="estimator-title"
      className="rounded-panel border border-line bg-white p-5 shadow-lg sm:p-8 lg:p-10"
    >
      <div className="grid gap-8 lg:grid-cols-[1fr_1.25fr] lg:gap-14">
        <div>
          <h2 id="estimator-title" className="font-display text-[24px] font-bold leading-tight text-ink md:text-[30px]">
            How big a system do you need?
          </h2>
          <label htmlFor="estimator-usage" className="mt-6 block text-[15px] text-body">
            Daily power usage
          </label>
          <p className="mt-1 font-display text-[44px] font-extrabold leading-none tracking-[-0.03em] text-ink tnum md:text-[52px]">
            {usage} <span className="text-[24px] font-bold tracking-normal text-body">kWh</span>
          </p>
          <input
            id="estimator-usage"
            type="range"
            min={MIN}
            max={MAX}
            value={usage}
            onChange={(event) => setUsage(Number(event.target.value))}
            aria-valuetext={`${usage} kilowatt-hours a day: about ${panelCount} panels and ${modules} battery modules`}
            className="range mt-6"
            style={{ '--range-fill': (usage - MIN) / (MAX - MIN) }}
          />
          <p className="mt-5 text-small text-body">
            Not sure of your figure?{' '}
            <Link to="/technical-guidance#daily-usage" className="text-link">
              Work it out from your appliances
            </Link>
          </p>
        </div>

        <div className="border-t border-line pt-7 lg:border-l lg:border-t-0 lg:pl-14 lg:pt-0">
          <dl className="grid gap-7 sm:grid-cols-[1.5fr_1fr] sm:gap-8">
            <div>
              <dt className="text-[15px] text-body">Solar panels</dt>
              <dd>
                <p className="mt-1 font-display text-[26px] font-bold leading-tight text-ink tnum">
                  {shownKw.toFixed(1)} kW
                </p>
                <p className="text-small text-body tnum">About {panelCount} panels</p>
                <div className="mt-4 flex flex-wrap content-start gap-1 sm:min-h-[104px]">
                  {Array.from({ length: panelCount }, (_, index) => (
                    <PanelTile key={index} index={index} />
                  ))}
                </div>
              </dd>
            </div>
            <div>
              <dt className="text-[15px] text-body">Battery storage</dt>
              <dd>
                <p className="mt-1 font-display text-[26px] font-bold leading-tight text-ink tnum">
                  {shownKwh.toFixed(1)} kWh
                </p>
                <p className="text-small text-body tnum">
                  About {modules} {modules === 1 ? 'module' : 'modules'}
                </p>
                <div className="mt-4 flex flex-col items-start gap-1">
                  {Array.from({ length: modules }, (_, index) => (
                    <BatteryTile key={index} index={index} />
                  ))}
                </div>
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
        <p className="max-w-2xl text-caption text-muted">
          A starting point, based on {PANEL_WATTS} W panels, {MODULE_KWH} kWh lithium modules and 4.5 peak sun hours.
          The inverter is sized on what you run at the same time. We confirm the design after an assessment.
        </p>
        <Button to={`/contact?usage=${usage}`} size="lg" className="shrink-0">
          Send us this figure
        </Button>
      </div>
    </section>
  )
}
