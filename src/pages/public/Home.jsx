import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useSettings } from '../../context/SettingsContext'
import { InstallerCredit } from '../../components/brand/InstallerCredit'
import { SolarDay } from '../../components/home/SolarDay'
import { SystemEstimator } from '../../components/home/SystemEstimator'
import { ErrorState } from '../../components/ui/States'
import { Button } from '../../components/ui/Button'

const BENEFITS = [
  {
    title: 'Sized for your load',
    text: 'We match panels, inverter and battery capacity to the power you actually use each day, with room to grow.',
  },
  {
    title: 'Clear written quotation',
    text: 'You receive the scope of work and the cost in writing. No work starts without your approval.',
  },
  {
    title: 'Safe electrical practice',
    text: 'Every installation includes proper earthing, protection devices and safe cabling.',
  },
  {
    title: 'Support after installation',
    text: 'Performance checks, cleaning, fault diagnosis and repair keep your system producing.',
  },
]

const PROCESS_STEPS = [
  {
    title: 'Tell us what you need',
    text: 'Share your location, your appliances and your daily power usage in kWh if you know it.',
  },
  {
    title: 'Assessment and sizing',
    text: 'We review your demand and recommend the panel, inverter and battery capacity that fits.',
  },
  {
    title: 'Clear quotation',
    text: 'You receive a written scope of work and quotation to approve before any work begins.',
  },
  {
    title: 'Installation and handover',
    text: 'The system is mounted, wired, earthed and tested, then we show you how to use and maintain it.',
  },
]

export default function Home() {
  const { settings } = useSettings()
  const { data, loading, error, reload } = useAsync(() => api.catalog.listServices(), [])

  const services = data ?? []
  const testimonials = Array.isArray(settings.testimonials) ? settings.testimonials : []
  const faqs = settings.faqs ?? []
  const hero = settings.hero ?? {}
  const title = String(hero.title || 'Solar power systems you can rely on').trim()

  return (
    <div>
      {/* Headline, photograph, and the estimator standing on its lower edge */}
      <section className="page-container pt-10 md:pt-16">
        <div className="grid items-end gap-6 lg:grid-cols-[1.45fr_1fr] lg:gap-16">
          <h1 className="font-display text-[44px] font-extrabold leading-[1.02] tracking-[-0.03em] text-ink sm:text-[60px] lg:text-[76px]">
            {title.split(/\s+/).map((word, index) => (
              <Fragment key={`${word}-${index}`}>
                <span className="hero-word" style={{ '--i': index }}>
                  <span>{word}</span>
                </span>{' '}
              </Fragment>
            ))}
          </h1>
          <div className="hero-follow lg:pb-2">
            <p className="lead max-w-md">
              {hero.subtitle ?? 'Solar panels, hybrid inverters and battery storage systems.'}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button to={hero.cta_link ?? '/contact'} size="lg">
                {hero.cta_label ?? 'Request a quote'}
              </Button>
              <Button to="/services" variant="secondary" size="lg">
                See our services
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-10 md:mt-14">
        <div className="hero-photo h-[300px] sm:h-[420px] lg:h-[560px]">
          <div className="hero-drift -mt-[90px] h-[calc(100%+90px)]">
            <img
              src="/hero-dusk.jpg"
              alt="A long row of solar panels in a field under a bright, cloudy sky"
              className="h-full w-full object-cover object-[30%_62%]"
            />
          </div>
        </div>
        <div className="page-container hero-card relative -mt-16 sm:-mt-24 lg:-mt-36">
          <SystemEstimator />
        </div>
      </section>

      {/* The three parts of a system, working through a day */}
      <section className="page-container py-20 md:py-28">
        <div data-reveal>
          <h2 className="section-title max-w-2xl">Watch a solar home run for a day</h2>
          <p className="lead mt-4 max-w-2xl">
            Panels, inverter and battery work as one system. We supply and install them together, or add to what you
            already have.
          </p>
        </div>
        <div data-reveal className="mt-10">
          <SolarDay />
        </div>
      </section>

      {/* Why Elumaka */}
      <section className="bg-cream py-20 md:py-28">
        <div className="page-container grid items-center gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20">
          <div data-reveal="wipe">
            <img
              src="/service-house-pv.jpg"
              alt="House with solar panels on its roofs, and its hybrid inverters and battery storage cabinet"
              className="aspect-square w-full object-cover"
              loading="lazy"
            />
          </div>
          <div>
            <h2 className="section-title">Why choose Elumaka Zero Emissions?</h2>
            <p className="lead mt-4">
              A solar system should be as dependable as the power it replaces. We start with what you use each day,
              recommend equipment to match, and stay available after it is installed.
            </p>
            <dl className="mt-9 grid gap-x-10 gap-y-7 sm:grid-cols-2">
              {BENEFITS.map((benefit, index) => (
                <div key={benefit.title} data-reveal style={{ '--i': index }}>
                  <dt className="font-display text-[18px] font-bold text-ink">{benefit.title}</dt>
                  <dd className="mt-1.5 text-[15px] leading-relaxed text-body">{benefit.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* From enquiry to handover */}
      <section className="page-container py-20 md:py-28">
        <h2 className="section-title">From enquiry to working system</h2>
        <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {PROCESS_STEPS.map((step, index) => (
            <li key={step.title} data-reveal style={{ '--i': index }}>
              <span className="process-line mb-5 block" aria-hidden="true" />
              <span className="font-display text-[30px] font-extrabold leading-none text-brand tnum">{index + 1}</span>
              <h3 className="mt-3 text-[19px] leading-snug">{step.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-body">{step.text}</p>
            </li>
          ))}
        </ol>
        <InstallerCredit className="mt-14" />
      </section>

      {/* Services */}
      <section className="page-container pb-20 md:pb-28">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="section-title">Our services</h2>
          <Link to="/services" className="text-link">
            See all service details
          </Link>
        </div>
        {error ? (
          <ErrorState className="mt-8" title="We could not load our services" message={error.message} onRetry={reload} />
        ) : loading ? (
          <div className="mt-8 space-y-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="skeleton h-24" />
            ))}
          </div>
        ) : (
          <ul className="mt-8 border-t border-line">
            {services.map((service, index) => (
              <li key={service.id} data-reveal="left" style={{ '--i': index % 5 }} className="border-b border-line">
                <Link
                  to={`/contact?service=${encodeURIComponent(service.title)}`}
                  className="group grid gap-x-10 gap-y-1.5 py-6 md:grid-cols-[1fr_1.3fr_auto] md:items-baseline"
                >
                  <h3 className="text-[20px] leading-snug transition-[color,translate] duration-300 group-hover:translate-x-2 group-hover:text-brand">{service.title}</h3>
                  <p className="text-md text-body">{service.summary}</p>
                  <span className="mt-1 font-semibold text-brand underline decoration-brand/30 underline-offset-4 group-hover:decoration-brand md:mt-0">
                    Request this
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Only when real testimonials are configured */}
      {testimonials.length > 0 && (
        <section className="bg-cream py-20 md:py-28">
          <div className="page-container">
            <h2 className="section-title">What our customers say</h2>
            <div className="mt-10 grid gap-10 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.map((testimonial, index) => (
                <figure key={`${testimonial.name ?? 'review'}-${index}`}>
                  <blockquote className="text-[18px] leading-relaxed text-ink">
                    &ldquo;{testimonial.quote}&rdquo;
                  </blockquote>
                  <figcaption className="mt-4 text-[15px]">
                    <span className="font-semibold text-ink">{testimonial.name}</span>
                    {testimonial.location && <span className="block text-muted">{testimonial.location}</span>}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Questions */}
      {faqs.length > 0 && (
        <section className="border-t border-line py-20 md:py-28">
          <div className="page-container grid gap-8 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
            <div>
              <h2 className="section-title">Frequently asked questions</h2>
              <p className="mt-4 max-w-sm text-md text-body">
                Can&apos;t find an answer? Call{' '}
                <a href={`tel:${settings.phone}`} className="text-link whitespace-nowrap tnum">
                  {settings.phone}
                </a>
                , {settings.support_hours}.
              </p>
            </div>
            <div className="border-t border-line">
              {faqs.map((faq) => (
                <details key={faq.q} className="group border-b border-line">
                  <summary className="flex cursor-pointer items-center justify-between gap-6 py-5 font-display text-[18px] font-bold leading-snug text-ink hover:text-brand">
                    {faq.q}
                    <Plus
                      size={20}
                      weight="bold"
                      className="shrink-0 text-brand transition-transform duration-200 group-open:rotate-45"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="max-w-2xl pb-6 pr-8 text-md leading-relaxed text-body">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
