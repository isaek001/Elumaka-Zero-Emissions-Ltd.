import { CheckCircle, EnvelopeSimple, MapPin, Phone, ShieldCheck, Sun, Truck, Wrench } from '@phosphor-icons/react'
import { useSettings } from '../../context/SettingsContext'
import { Button } from '../../components/ui/Button'
import { SectionHeader } from '../../components/ui/Card'

const VALUES = [
  {
    icon: ShieldCheck,
    title: 'Honest information',
    text: 'Specifications, warranty terms and stock levels come from the product record. We do not publish invented ratings, reviews or sales numbers.',
  },
  {
    icon: Truck,
    title: 'Trackable fulfilment',
    text: 'Every paid and approved purchase can be followed unit by unit — from approved to assigned, shipped, ready for pickup and collected.',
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

  return (
    <div>
      <section className="border-b border-line bg-mint">
        <div className="page-container py-10 md:py-14">
          <p className="eyebrow mb-2">About us</p>
          <h1 className="max-w-3xl text-[30px] font-bold leading-[1.12] tracking-[-0.02em] text-brand-deep sm:text-[38px]">
            {settings.company_name}
          </h1>
          <p className="mt-3 max-w-2xl text-body leading-relaxed text-body">{settings.about_short}</p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Button to="/shop" size="lg" icon={Sun}>
              Shop solar products
            </Button>
            <Button to="/contact" size="lg" variant="secondary" icon={EnvelopeSimple}>
              Talk to our team
            </Button>
          </div>
        </div>
      </section>

      <section className="page-container grid items-start gap-8 py-8 md:py-12 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <SectionHeader eyebrow="Who we are" title="Reliable solar power for Nigerian homes and businesses" />
          <div className="space-y-3 text-small leading-relaxed text-body">
            <p>
              {settings.company_name} supplies solar panels, inverters, batteries and accessories, alongside
              installation, maintenance and repair services. We believe a solar purchase should be easy to
              understand and easy to track — from the moment you pay to the moment you collect your equipment.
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
              'Verified Paystack & Monnify payments',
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
        <div className="overflow-hidden rounded-panel border border-line bg-white">
          <img
            src="/products/installation.jpg"
            alt="Technician carrying a solar panel at an installation site"
            className="aspect-[4/3] w-full object-cover"
            loading="lazy"
          />
          <div className="p-4">
            <p className="text-small font-semibold text-ink">Solar installation site</p>
            <p className="mt-0.5 text-caption text-muted">
              A ground-mounted array under construction. Photos on this website are illustrative of the equipment
              categories we sell.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-surface py-8 md:py-10">
        <div className="page-container">
          <SectionHeader eyebrow="What we stand for" title="How we work" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map(({ icon: Icon, title, text }) => (
              <article key={title} className="rounded-card border border-line bg-white p-4">
                <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-md bg-mint text-brand-dark">
                  <Icon size={19} weight="fill" />
                </span>
                <h3 className="text-small font-semibold text-ink">{title}</h3>
                <p className="mt-1 text-caption leading-relaxed text-body">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="page-container grid gap-6 py-8 md:py-12 lg:grid-cols-2">
        <div className="rounded-card border border-line bg-white p-5">
          <h2 className="text-[18px] font-semibold text-ink">Company information</h2>
          <p className="mt-1 text-caption text-muted">
            Some company details below are placeholders pending confirmation and should be updated in the
            administration settings before launch.
          </p>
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

        <div className="rounded-card border border-line bg-white p-5">
          <h2 className="text-[18px] font-semibold text-ink">Collection locations</h2>
          <p className="mt-1 text-small text-body">
            Choose a collection location at checkout. You will be notified when your items arrive and are ready
            for pickup.
          </p>
          <ul className="mt-4 space-y-3">
            {(settings.collection_locations ?? []).map((location) => (
              <li key={location.id ?? location.name} className="rounded-md border border-line bg-surface p-3">
                <p className="text-small font-semibold text-ink">{location.name}</p>
                <p className="mt-0.5 text-caption text-body">{location.address}</p>
                <p className="text-caption text-muted">
                  {location.city}, {location.state} · {location.hours}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-caption text-muted">
            Collection addresses shown above are placeholders. Our team confirms the exact address and pickup
            instructions in your notification before you travel.
          </p>
        </div>
      </section>
    </div>
  )
}
