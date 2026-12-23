import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle,
  ClipboardText,
  EnvelopeSimple,
  Lightning,
  MagnifyingGlass,
  Phone,
  ShieldCheck,
  Sun,
  Wrench,
} from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useSettings } from '../../context/SettingsContext'
import { Button } from '../../components/ui/Button'
import { ErrorState } from '../../components/ui/States'
import { SectionHeader } from '../../components/ui/Card'

const PROCESS = [
  {
    icon: Phone,
    title: '1. Tell us what you need',
    text: 'Share your location, appliances or the problem you want solved. We respond with next steps and what information we need.',
  },
  {
    icon: MagnifyingGlass,
    title: '2. Assessment & sizing',
    text: 'We review your energy demand and recommend an array, inverter and battery capacity that fits your budget.',
  },
  {
    icon: ClipboardText,
    title: '3. Clear quotation',
    text: 'You receive a written scope of work and quotation before any work begins. No work starts without your approval.',
  },
  {
    icon: Wrench,
    title: '4. Installation & handover',
    text: 'Our technicians mount, wire, earth, configure and test the system, then walk you through how to use and maintain it.',
  },
]

export default function Services() {
  const { settings } = useSettings()
  const { data: services, loading, error, reload } = useAsync(() => api.catalog.listServices(), [])

  return (
    <div>
      <section className="border-b border-line bg-cream">
        <div className="page-container grid items-center gap-8 py-10 md:py-16 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          <div>
            <p className="eyebrow mb-4 inline-flex items-center gap-2.5">
              <span className="h-px w-6 bg-brand-dark" aria-hidden="true" />
              Installation &amp; support
            </p>
            <h1 className="font-display text-[36px] font-semibold leading-[0.98] tracking-[-0.045em] text-ink sm:text-[48px] lg:text-[58px]">
              Solar services that start with your actual energy needs
            </h1>
            <p className="mt-5 max-w-xl text-[14.5px] leading-relaxed text-body">
              Buying hardware is only part of the job. Our team helps you size the system correctly, install it
              safely, set up high voltage battery storage and monitoring, and keep it performing. Every job starts
              with a conversation — not a sales script.
            </p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              <Button
                to="/contact?service=Energy audit and system sizing"
                size="lg"
                className="rounded-full px-7"
                icon={EnvelopeSimple}
              >
                Request an assessment
              </Button>
              <Button to="/shop" size="lg" variant="secondary" className="rounded-full px-7" icon={Sun}>
                Browse equipment
              </Button>
            </div>
          </div>
          <div className="overflow-hidden rounded-panel border border-line bg-paper">
            <img
              src="/products/installation.jpg"
              alt="Solar panels being installed on a ground-mounted mounting structure"
              className="aspect-[4/3] w-full object-cover"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      <section className="page-container py-12 md:py-16">
        <SectionHeader
          eyebrow="What we offer"
          title="Our services"
          description="Every service starts with an assessment and a clear written quotation before any work begins."
        />
        {error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : loading ? (
          <div className="grid gap-3 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="skeleton h-44 rounded-card" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {(services ?? []).map((service) => (
              <article key={service.id} className="flex flex-col overflow-hidden rounded-card border border-line bg-paper">
                {service.image_url && (
                  <div className="aspect-[16/9] overflow-hidden border-b border-line bg-surface">
                    <img
                      src={service.image_url}
                      alt={service.title}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-5 md:p-6">
                  <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-ink text-gold">
                    <Wrench size={20} weight="fill" />
                  </span>
                  <h2 className="font-display text-[22px] font-semibold leading-tight tracking-[-0.03em] text-ink">
                    {service.title}
                  </h2>
                  <p className="mt-1.5 text-small font-medium text-brand-dark">{service.summary}</p>
                  <p className="mt-2 flex-1 text-small leading-relaxed text-body">{service.description}</p>
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
                    <p className="text-caption text-muted">Quoted after assessment</p>
                    <Link
                      to={`/contact?service=${encodeURIComponent(service.title)}`}
                      className="inline-flex items-center gap-1 text-small font-semibold text-brand-dark hover:underline"
                    >
                      Request this service <ArrowRight size={14} weight="bold" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="border-y border-line bg-paper py-12 md:py-16">
        <div className="page-container">
          <SectionHeader
            eyebrow="How it works"
            title="From enquiry to handover"
            description="A simple, transparent process with no surprises."
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS.map(({ icon: Icon, title, text }) => (
              <article key={title} className="rounded-card border border-line bg-cream p-5">
                <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand-dark">
                  <Icon size={20} weight="fill" />
                </span>
                <h3 className="font-display text-[18px] font-semibold tracking-[-0.02em] text-ink">{title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-body">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="page-container py-12 md:py-16">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: 'Qualified technicians',
              text: 'Installations are carried out with proper earthing, protection devices and safe cabling practice.',
            },
            {
              icon: Lightning,
              title: 'Sized for your load',
              text: 'We match inverter, battery and array capacity to your real consumption, leaving room to grow.',
            },
            {
              icon: CheckCircle,
              title: 'Support after install',
              text: 'Performance checks, cleaning and fault diagnosis keep your system producing what you paid for.',
            },
          ].map(({ icon: Icon, title, text }) => (
            <article key={title} className="rounded-card border border-line bg-paper p-5">
              <Icon size={22} weight="fill" className="mb-3 text-brand-dark" />
              <h3 className="font-display text-[18px] font-semibold tracking-[-0.02em] text-ink">{title}</h3>
              <p className="mt-1.5 text-small leading-relaxed text-body">{text}</p>
            </article>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-5 rounded-panel bg-night p-6 text-cream md:p-8">
          <div>
            <h2 className="font-display text-[26px] font-semibold tracking-[-0.03em] text-cream">
              Not sure which service you need?
            </h2>
            <p className="mt-1.5 text-small text-cream/70">
              Call {settings.phone} or send a message — we will point you in the right direction.
            </p>
          </div>
          <Button to="/contact" variant="gold" className="rounded-full px-6" icon={EnvelopeSimple}>
            Contact our team
          </Button>
        </div>
      </section>
    </div>
  )
}
