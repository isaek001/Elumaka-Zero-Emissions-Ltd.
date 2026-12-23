import { Button } from '../../components/ui/Button'
import { InstallerCredit } from '../../components/brand/InstallerCredit'
import { SUN_HOURS, estimateSystem } from '../../lib/sizing'

const TOPICS = [
  { id: 'daily-usage', label: 'Daily power usage' },
  { id: 'solar-panels', label: 'Solar panels' },
  { id: 'hybrid-inverters', label: 'Hybrid inverters' },
  { id: 'battery-storage', label: 'Battery storage' },
  { id: 'safety-and-care', label: 'Safety and care' },
]

// Example household. kWh per day = watts x quantity x hours / 1000.
const EXAMPLE_LOADS = [
  { name: 'LED bulbs', watts: 10, quantity: 8, hours: 6 },
  { name: 'Standing fans', watts: 60, quantity: 3, hours: 8 },
  { name: 'Television', watts: 100, quantity: 1, hours: 5 },
  { name: 'Laptop', watts: 65, quantity: 2, hours: 4 },
  { name: 'Refrigerator (average draw)', watts: 60, quantity: 1, hours: 24 },
]

const kwh = (load) => (load.watts * load.quantity * load.hours) / 1000
const TOTAL_KWH = EXAMPLE_LOADS.reduce((sum, load) => sum + kwh(load), 0)
const EXAMPLE = estimateSystem(TOTAL_KWH)

function Topic({ id, title, intro, points, children }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-line pt-8 first:border-t-0 first:pt-0 md:pt-12">
      <h2 data-reveal className="section-title">
        {title}
      </h2>
      <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-body">{intro}</p>
      {children}
      {points && (
        <dl className="mt-8 grid gap-x-12 gap-y-7 sm:grid-cols-2">
          {points.map((point, index) => (
            <div key={point.term} data-reveal style={{ '--i': index }}>
              <dt className="font-display text-[18px] font-bold text-ink">{point.term}</dt>
              <dd className="mt-1.5 text-[15px] leading-relaxed text-body">{point.text}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}

export default function TechnicalGuidance() {
  return (
    <div>
      <section className="page-container stagger py-10 md:py-16">
        <h1 className="page-title">Technical Guidance</h1>
        <p className="lead mt-5 max-w-2xl">
          How to work out what you use, and what that means for your solar panels, hybrid inverter and battery
          storage. Use it to prepare for a quotation; we confirm the final design after an assessment.
        </p>
      </section>

      <div className="page-container grid gap-10 pb-16 md:pb-24 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:self-start">
          <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
            {TOPICS.map((topic) => (
              <li key={topic.id}>
                <a
                  href={`#${topic.id}`}
                  className="inline-flex min-h-10 items-center rounded-btn bg-surface px-3.5 text-[15px] font-medium text-body transition-colors hover:bg-mint hover:text-brand-dark lg:w-full lg:bg-transparent"
                >
                  {topic.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 space-y-12 md:space-y-16">
          <Topic
            id="daily-usage"
            title="Work out your daily power usage"
            intro="Every part of the system is sized from the energy you use in a day, measured in kilowatt-hours (kWh). For each appliance, multiply its watts by how many you have and the hours they run, then divide by 1,000."
          >
            <div className="mt-6 overflow-x-auto rounded-card border border-line">
              <table className="w-full min-w-[480px] text-left text-small">
                <caption className="px-4 pt-4 text-left text-caption text-muted">Example home</caption>
                <thead>
                  <tr className="border-b border-line text-ink">
                    <th scope="col" className="px-4 py-3 font-semibold">Appliance</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Watts</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Quantity</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Hours a day</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">kWh a day</th>
                  </tr>
                </thead>
                <tbody className="text-body tnum">
                  {EXAMPLE_LOADS.map((load) => (
                    <tr key={load.name} className="border-b border-line">
                      <th scope="row" className="px-4 py-3 font-medium text-ink">{load.name}</th>
                      <td className="px-4 py-3 text-right">{load.watts}</td>
                      <td className="px-4 py-3 text-right">{load.quantity}</td>
                      <td className="px-4 py-3 text-right">{load.hours}</td>
                      <td className="px-4 py-3 text-right">{kwh(load).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="font-semibold text-ink tnum">
                    <th scope="row" colSpan={4} className="px-4 py-3">Total daily power usage</th>
                    <td className="px-4 py-3 text-right">{TOTAL_KWH.toFixed(2)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <p className="mt-4 max-w-2xl text-md leading-relaxed text-body">
              The wattage is on each appliance&rsquo;s rating plate. If you have an electricity meter, read it at the
              same time on two days in a row: the difference is your daily usage in kWh.
            </p>
          </Topic>

          <Topic
            id="solar-panels"
            title="Solar panels"
            intro={`Divide your daily usage by the peak sun hours at your site, then allow for losses from heat, dust and wiring. With ${SUN_HOURS} peak sun hours and 75% overall efficiency, the example home needs about ${EXAMPLE.panelKw.toFixed(1)} kW of panels.`}
            points={[
              { term: 'Shade', text: 'Shade on one panel can reduce the output of others on the same string. Check for trees, tanks and neighbouring walls through the day.' },
              { term: 'Direction and tilt', text: 'Panels should face the equator: south in the northern hemisphere. A slight tilt helps rain wash off dust.' },
              { term: 'Roof condition', text: 'The roof has to carry the panels and the wind load for decades. Repair weak timbers or sheets before mounting.' },
              { term: 'Panel type', text: 'Monocrystalline panels give more power from a small roof. Bifacial panels gain most over bright, reflective ground.' },
            ]}
          />

          <Topic
            id="hybrid-inverters"
            title="Hybrid inverters"
            intro="A hybrid inverter manages solar, battery and grid or generator power in one unit. Size it on the power you need at one moment, not on your daily kWh."
            points={[
              { term: 'Running load', text: 'Add the watts of everything that may run at the same time, then leave about 25% spare for growth.' },
              { term: 'Starting surge', text: 'Pumps, fridges and air conditioners draw several times their running power for a moment at start-up. The surge rating must cover it.' },
              { term: 'Battery match', text: 'The inverter must support the battery’s voltage and communicate with its battery management system.' },
              { term: 'Solar input limits', text: 'Panel strings must stay inside the inverter’s voltage and current limits, including on the coldest mornings, when panel voltage is highest.' },
            ]}
          />

          <Topic
            id="battery-storage"
            title="Battery storage systems"
            intro={`Store enough for the hours without sun, then allow for the part of the battery you should not use. If the example home uses 60% of its energy after dark, a lithium battery used to 80% depth needs about ${EXAMPLE.batteryKwh.toFixed(1)} kWh of capacity.`}
            points={[
              { term: 'Lithium iron phosphate', text: 'Commonly used to 80% depth or more, with a long cycle life and little upkeep.' },
              { term: 'Gel and AGM', text: 'Lower purchase cost, but best kept to about 50% depth, so you need more capacity for the same usable energy.' },
              { term: 'High voltage systems', text: 'Stacked modules run at lower current for the same power, which suits larger homes and businesses. They need a compatible inverter and trained installers.' },
              { term: 'Location', text: 'Choose a cool, dry, ventilated space with clear access. Heat shortens the life of every battery type.' },
            ]}
          />

          <Topic
            id="safety-and-care"
            title="Safety and care"
            intro="Solar panels produce voltage whenever there is light, so the DC side stays live even with the inverter off. Leave wiring, isolation and repairs to a qualified installer."
            points={[
              { term: 'Protection', text: 'Every system needs earthing, surge protection, correctly rated breakers or fuses, and labelled DC and AC isolators.' },
              { term: 'Cleaning', text: 'Wash panels early or late in the day with plain water and a soft brush. Never walk on them.' },
              { term: 'Monitoring', text: 'Check generation and battery charge regularly. A sudden drop usually points to shade, dirt or a tripped breaker.' },
              { term: 'Inspection', text: 'Have connections, mountings and protection devices checked at least once a year.' },
            ]}
          />

          <InstallerCredit />

          <section data-reveal className="rounded-panel bg-night p-6 text-white md:p-10">
            <h2 className="section-title text-white">Have your daily kWh figure?</h2>
            <p className="mt-3 max-w-xl text-[17px] leading-relaxed text-white/85">
              Add it to the contact form and we can start sizing your system. If you are not sure, send your list of
              appliances instead.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button to="/contact" variant="gold" size="lg">
                Contact us
              </Button>
              <Button to="/services" variant="outline-light" size="lg">
                See our services
              </Button>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
