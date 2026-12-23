import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useSettings } from '../../context/SettingsContext'
import { cn } from '../../lib/utils'
import { Button } from '../../components/ui/Button'
import { ErrorState } from '../../components/ui/States'
import { InstallerCredit } from '../../components/brand/InstallerCredit'

const PROCESS = [
  {
    title: 'Tell us what you need',
    text: 'Share your location, appliances or the problem you want solved. We reply with next steps and what we need to know.',
  },
  {
    title: 'Assessment and sizing',
    text: 'We review your energy demand and recommend an array, inverter and battery capacity that fits your budget.',
  },
  {
    title: 'Clear quotation',
    text: 'You receive a written scope of work and quotation. No work starts without your approval.',
  },
  {
    title: 'Installation and handover',
    text: 'Our technicians mount, wire, earth, configure and test the system, then show you how to use and maintain it.',
  },
]

export default function Services() {
  const { settings } = useSettings()
  const { data: services, loading, error, reload } = useAsync(() => api.catalog.listServices(), [])

  return (
    <div>
      <section className="page-container grid items-center gap-10 py-10 md:py-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <div className="stagger">
          <h1 className="page-title">Solar services that start with your actual energy needs</h1>
          <p className="lead mt-5 max-w-xl">
            We size the system correctly, install it safely, set up high voltage battery storage and monitoring, and
            keep it performing.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button to="/contact?service=Energy audit and system sizing" size="lg">
              Request an assessment
            </Button>
            <Button to="/technical-guidance" size="lg" variant="secondary">
              Read technical guidance
            </Button>
          </div>
        </div>
        <div data-reveal="wipe">
          <img
            src="/service-house-pv.jpg"
            alt="House with solar panels on its roofs, and its two hybrid inverters and battery storage cabinet"
            className="aspect-square w-full object-cover"
          />
        </div>
      </section>

      <section className="page-container pb-16 md:pb-24">
        <h2 className="section-title" data-reveal>
          Our services
        </h2>
        <p className="lead mt-3 max-w-2xl" data-reveal>
          Every job starts with an assessment and a written quotation.
        </p>
        {error ? (
          <ErrorState className="mt-8" message={error.message} onRetry={reload} />
        ) : loading ? (
          <div className="mt-8 space-y-6">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="skeleton h-60" />
            ))}
          </div>
        ) : (
          <div className="mt-10 border-t border-line">
            {(services ?? []).map((service) => (
              <article
                key={service.id}
                className={cn(
                  'grid items-center gap-6 border-b border-line py-8 md:gap-12 md:py-10',
                  service.image_url && 'md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]',
                )}
              >
                {service.image_url && (
                  <div data-reveal="wipe">
                    <img src={service.image_url} alt="" className="aspect-[3/2] w-full object-cover" loading="lazy" />
                  </div>
                )}
                <div data-reveal>
                  <h3 className="text-[25px] leading-tight md:text-[30px]">{service.title}</h3>
                  <p className="mt-2 text-[17px] font-medium text-ink">{service.summary}</p>
                  <p className="mt-2 max-w-2xl text-md text-body">{service.description}</p>
                  <Button to={`/contact?service=${encodeURIComponent(service.title)}`} variant="outline" className="mt-5">
                    Request this service
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
        <InstallerCredit className="border-t-0" />
      </section>

      <section className="bg-cream py-16 md:py-24">
        <div className="page-container">
          <h2 className="section-title">From enquiry to handover</h2>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS.map((step, index) => (
              <li key={step.title} data-reveal style={{ '--i': index }}>
                <span className="process-line mb-5 block" aria-hidden="true" />
                <span className="font-display text-[30px] font-extrabold leading-none text-brand tnum">{index + 1}</span>
                <h3 className="mt-3 text-[19px] leading-snug">{step.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-body">{step.text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-12 text-[17px] text-body">
            Not sure which service you need? Call{' '}
            <a href={`tel:${settings.phone}`} className="text-link tnum">
              {settings.phone}
            </a>{' '}
            and we will point you in the right direction.
          </p>
        </div>
      </section>
    </div>
  )
}
