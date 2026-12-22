import { ArrowUpRight, EnvelopeSimple, MapPin, Phone, Sun } from '@phosphor-icons/react'
import { useSettings } from '../../context/SettingsContext'
import { Button } from '../../components/ui/Button'
import { SectionHeader } from '../../components/ui/Card'
import { getMapLinks, isAppleDevice } from '../../lib/maps'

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

      <section className="border-b border-line py-10 md:py-16">
        <div className="page-container grid items-start gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
          <div>
            <SectionHeader eyebrow="Our heritage" title="Elumaka Storyline" />
            <p
              className="mt-6 select-none font-display text-[86px] leading-[0.55] text-brand/25 md:text-[110px]"
              aria-hidden="true"
            >
              &ldquo;
            </p>
            <div className="mt-4 h-1 w-16 rounded-full bg-brand" aria-hidden="true" />
          </div>

          <article className="rounded-panel border border-line bg-paper p-5 md:p-8">
            <div className="space-y-4 text-[15px] leading-relaxed text-body md:text-[16px]">
              <p className="font-display text-[21px] font-semibold leading-[1.35] tracking-[-0.02em] text-ink md:text-[25px]">
                Elumaka was my great-grand uncle, born around 1851. He was one of three sons born to Oheme.
              </p>
              <p>
                For reasons unknown, Elumaka had no child of his own biologically.
              </p>
              <p>
                When his two brothers regrettably passed, he graciously took on the challenge of raising his
                brothers&rsquo; children, all nine of them!
              </p>
            </div>
            <p className="mt-6 rounded-card border border-brand/15 bg-mint/60 p-4 text-[15px] font-medium leading-relaxed text-brand-deep md:p-5 md:text-[16px]">
              Elumaka Zero Emissions Ltd is named in his honor, and also in honor of all father-figures around the
              world taking on the tremendous responsibility of parenting kids.
            </p>
          </article>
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
