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
import { formatNaira } from '../../lib/utils'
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
      <section className="border-b border-line bg-mint">
        <div className="page-container grid items-center gap-6 py-8 md:py-12 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="eyebrow mb-2">Installation &amp; support</p>
            <h1 className="text-[30px] font-bold leading-[1.12] tracking-[-0.02em] text-brand-deep sm:text-[36px]">
              Solar services that start with your actual energy needs
            </h1>
            <p className="mt-3 max-w-xl text-small leading-relaxed text-body">
              Buying hardware is only part of the job. Our team helps you size the system correctly, install it
              safely and keep it performing. Every job starts with a conversation — not a sales script.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Button to="/contact?service=Energy audit and system sizing" size="lg" icon={EnvelopeSimple}>
                Request an assessment
              </Button>
              <Button to="/shop" size="lg" variant="secondary" icon={Sun}>
                Browse equipment
              </Button>
            </div>
          </div>
          <div className="overflow-hidden rounded-panel border border-white bg-white">
            <img
              src="/products/installation.jpg"
              alt="Solar panels being installed on a ground-mounted mounting structure"
              className="aspect-[4/3] w-full object-cover"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      <section className="page-container py-8 md:py-10">
        <SectionHeader
          eyebrow="What we offer"
          title="Our services"
          description="Service prices are starting points only. Your final quotation depends on site conditions and scope of work."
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
              <article key={service.id} className="flex flex-col rounded-card border border-line bg-white p-5">
                <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-mint text-brand-dark">
                  <Wrench size={20} weight="fill" />
                </span>
                <h2 className="text-[18px] font-semibold text-ink">{service.title}</h2>
                <p className="mt-1 text-small font-medium text-brand-dark">{service.summary}</p>
                <p className="mt-2 flex-1 text-small leading-relaxed text-body">{service.description}</p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                  {Number(service.price_from) > 0 ? (
                    <p className="text-caption text-muted">
                      From <span className="text-small font-semibold text-ink tnum">{formatNaira(service.price_from)}</span>
                    </p>
                  ) : (
                    <p className="text-caption text-muted">Quoted after assessment</p>
                  )}
                  <Link
                    to={`/contact?service=${encodeURIComponent(service.title)}`}
                    className="inline-flex items-center gap-1 text-small font-semibold text-brand-dark hover:underline"
                  >
                    Request this service <ArrowRight size={14} weight="bold" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="border-y border-line bg-surface py-8 md:py-10">
        <div className="page-container">
          <SectionHeader
            eyebrow="How it works"
            title="From enquiry to handover"
            description="A simple, transparent process with no surprises."
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS.map(({ icon: Icon, title, text }) => (
              <article key={title} className="rounded-card border border-line bg-white p-4">
                <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-soft text-brand-dark">
                  <Icon size={20} weight="fill" />
                </span>
                <h3 className="text-small font-semibold text-ink">{title}</h3>
                <p className="mt-1 text-caption leading-relaxed text-body">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="page-container py-8 md:py-10">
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
            <article key={title} className="rounded-card border border-line bg-white p-5">
              <Icon size={22} weight="fill" className="mb-2 text-brand" />
              <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
              <p className="mt-1 text-small leading-relaxed text-body">{text}</p>
            </article>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-panel border border-brand/15 bg-soft/60 p-5">
          <div>
            <h2 className="text-[18px] font-semibold text-brand-deep">Not sure which service you need?</h2>
            <p className="mt-1 text-small text-body">
              Call {settings.phone} or send a message — we will point you in the right direction.
            </p>
          </div>
          <Button to="/contact" icon={EnvelopeSimple}>
            Contact our team
          </Button>
        </div>
      </section>
    </div>
  )
}
