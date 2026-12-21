import { ArrowUpRight, CheckCircle, EnvelopeSimple, MapPin, Phone, ShieldCheck, Sun, Truck, Wrench } from '@phosphor-icons/react'
import { useSettings } from '../../context/SettingsContext'
import { Button } from '../../components/ui/Button'
import { SectionHeader } from '../../components/ui/Card'
import { getMapLinks, isAppleDevice } from '../../lib/maps'

const VALUES = [
  {
    icon: ShieldCheck,
    title: 'Honest information',
    text: 'Specifications, warranty terms and stock levels come from the product record. We do not publish invented ratings, reviews or sales numbers.',
  },
  {
    icon: Truck,
    title: 'Trackable fulfilment',
    text: 'Every paid and approved purchase can be followed unit by unit - from approved to assigned, shipped, ready for pickup and collected.',
  },
  {
    icon: Wrench,
    title: 'Practical support',
    text: 'We help you confirm the right capacity and specification before you buy, and support you after installation.',
  },
  {
    icon: Sun,
    title: 'Built for Nigeria',
    text: 'Our catalogue and services are chosen with Nigerian homes, businesses and community projects in mind.',
  },
]

export default function About() {
  const { settings } = useSettings()
  const mapLinks = getMapLinks(settings.address)
  const appleDevice = isAppleDevice()
  const mapLink = appleDevice ? mapLinks.apple : mapLinks.google
  const mapLabel = appleDevice ? 'Open in Apple Maps' : 'Open in Google Maps'

  return (
    <div>
      <section className="relative overflow-hidden bg-night text-cream">
        <img
          src="/hero-solar.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-[#0b1f17]/70" aria-hidden="true" />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#0b1f17]/90 via-[#0b1f17]/55 to-[#0b1f17]/20"
          aria-hidden="true"
        />
        <div className="page-container relative z-10 py-14 md:py-24">
          <p className="eyebrow-light mb-4">About us</p>
          <h1 className="max-w-3xl font-display text-[36px] font-semibold leading-[0.98] tracking-[-0.045em] text-cream sm:text-[52px] lg:text-[64px]">
            {settings.company_name}
          </h1>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-cream/75">{settings.about_short}</p>
          <div className="mt-7 flex flex-wrap gap-2.5">
            <Button to="/shop" size="lg" variant="gold" className="rounded-full px-7" icon={Sun}>
              View products
            </Button>
            <Button to="/contact" size="lg" variant="outline-light" className="rounded-full px-7" icon={EnvelopeSimple}>
              Talk to our team
            </Button>
          </div>
        </div>
      </section>

      <section className="page-container grid items-start gap-8 py-10 md:py-16 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <div>
          <SectionHeader eyebrow="Who we are" title="Reliable solar power for Nigerian homes and businesses" />
          <div className="space-y-3 text-small leading-relaxed text-body">
            <p>
              {settings.company_name} supplies solar panels, inverters, batteries and accessories, alongside
              installation, maintenance and repair services. We believe a solar purchase should be easy to
              understand and easy to track - from the moment you pay to the moment you collect your equipment.
            </p>
            <p>
              Our online store shows live stock levels, clear technical specifications and genuine pricing in
              Nigerian Naira. Orders are reviewed by our team, paid securely through verified payment providers,
              and fulfilled through tracked shipping batches.
            </p>
            <p>
              Whether you are powering a family home, a shop, an office or a community project, our team will help
              you confirm the right equipment for your load and budget before you commit.
            </p>
          </div>
          <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {[
              'Verified Paystack payments',
              'Batch-level shipment visibility',
              'Collection confirmed in your account',
              'Clear, written service quotations',
            ].map((item) => (
              <p key={item} className="flex items-start gap-2 text-small text-body">
                <CheckCircle size={17} weight="fill" className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                {item}
              </p>
            ))}
          </div>
        </div>
        <div className="overflow-hidden rounded-panel border border-line bg-paper">
          <img
            src="/products/installation.jpg"
            alt="Technician carrying a solar panel at an installation site"
            className="aspect-[4/3] w-full object-cover"
            loading="lazy"
          />
          <div className="p-5">
            <p className="text-small font-semibold text-ink">Solar installation site</p>
            <p className="mt-0.5 text-caption text-muted">
              A ground-mounted array under construction. Photos on this website are illustrative of the equipment
              categories we sell.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-paper py-12 md:py-16">
        <div className="page-container">
          <SectionHeader eyebrow="What we stand for" title="How we work" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map(({ icon: Icon, title, text }) => (
              <article key={title} className="rounded-card border border-line bg-cream p-5">
                <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-ink text-gold">
                  <Icon size={19} weight="fill" />
                </span>
                <h3 className="font-display text-[18px] font-semibold tracking-[-0.02em] text-ink">{title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-body">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="page-container grid gap-5 py-12 md:py-16 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="rounded-card border border-line bg-paper p-5 md:p-6">
          <h2 className="font-display text-[24px] font-semibold tracking-[-0.03em] text-ink">Company information</h2>
          <p className="mt-1 text-caption text-muted">Reach our team using the details below.</p>
          <dl className="mt-4 space-y-3 text-small">
            <div className="flex items-start gap-2.5">
              <MapPin size={17} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
              <div>
                <dt className="font-medium text-ink">Address</dt>
                <dd className="text-body">{settings.address}</dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Phone size={17} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
              <div>
                <dt className="font-medium text-ink">Phone</dt>
                <dd className="text-body tnum">{settings.phone}</dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <EnvelopeSimple size={17} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
              <div>
                <dt className="font-medium text-ink">Email</dt>
                <dd className="text-body">{settings.email}</dd>
              </div>
            </div>
          </dl>
        </div>

        <div className="overflow-hidden rounded-card border border-line bg-paper">
          <iframe
            title={`Map showing ${settings.address}`}
            src={mapLinks.embed}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
            className="h-[300px] w-full border-0"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4 md:p-5">
            <div className="flex min-w-0 items-start gap-2.5">
              <MapPin size={17} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-small font-semibold text-ink">Visit our office</p>
                <p className="mt-0.5 text-caption text-body">{settings.address}</p>
              </div>
            </div>
            <a
              href={mapLink}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-btn border border-ink/25 px-4 text-[12px] font-semibold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-cream"
            >
              {mapLabel}
              <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}
