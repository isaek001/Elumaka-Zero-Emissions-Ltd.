import { useSettings } from '../../context/SettingsContext'
import { Button } from '../../components/ui/Button'
import { InstallerCredit } from '../../components/brand/InstallerCredit'
import { getMapLinks, isAppleDevice } from '../../lib/maps'

export default function About() {
  const { settings } = useSettings()
  const rcNumber = String(settings.rc_number ?? '').trim()
  const mapLinks = getMapLinks(settings.address)
  const appleDevice = isAppleDevice()

  const details = [
    rcNumber && { label: 'Company registration', value: `RC ${rcNumber}` },
    { label: 'Address', value: settings.address },
    { label: 'Phone', value: settings.phone, href: `tel:${settings.phone}` },
    { label: 'Email', value: settings.email, href: `mailto:${settings.email}` },
    { label: 'Support hours', value: settings.support_hours },
  ].filter((item) => item && item.value)

  return (
    <div>
      <section className="page-container py-10 md:py-16">
        <div className="stagger max-w-4xl">
          <h1 className="page-title">{settings.company_name}</h1>
          <p className="lead mt-5 max-w-2xl">{settings.about_short}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button to="/contact" size="lg">
              Talk to our team
            </Button>
            <Button to="/services" size="lg" variant="secondary">
              See our services
            </Button>
          </div>
        </div>
      </section>

      <section className="bg-night py-16 text-white md:py-24">
        <div className="page-container grid items-center gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
          <div data-reveal="wipe">
            <img
              src="/logo.jpeg"
              alt="The Elumaka Zero Emissions Ltd logo on a sign at a solar farm, beside an Elumaka energy storage cabinet"
              width="745"
              height="747"
              className="aspect-square w-full"
            />
          </div>
          <div>
            <h2 className="section-title text-white" data-reveal>
              Elumaka Storyline
            </h2>
            <div className="mt-6 space-y-4 text-[17px] leading-relaxed text-white/85">
              <p
                data-reveal
                className="font-display text-[24px] font-bold leading-[1.35] tracking-[-0.01em] text-white md:text-[30px]"
              >
                Elumaka was my great-grand uncle, born around 1851. He was one of three sons born to Oheme.
              </p>
              <p data-reveal>For reasons unknown, Elumaka had no child of his own biologically.</p>
              <p data-reveal>
                When his two brothers regrettably passed, he graciously took on the challenge of raising his
                brothers&rsquo; children, all nine of them!
              </p>
              <p data-reveal className="border-t border-night-line pt-5 font-medium text-gold-soft">
                Elumaka Zero Emissions Ltd is named in his honor, and also in honor of all father-figures around the
                world taking on the tremendous responsibility of parenting kids.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="page-container py-16 md:py-24">
        <InstallerCredit />
        <div className="mt-14 grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
          <div>
            <h2 className="section-title">Visit or contact us</h2>
            <dl className="mt-6 divide-y divide-line border-y border-line">
              {details.map(({ label, value, href }) => (
                <div key={label} className="py-4">
                  <dt className="text-small text-muted">{label}</dt>
                  <dd className="mt-0.5 break-words text-[17px] font-medium text-ink tnum">
                    {href ? (
                      <a href={href} className="underline-offset-4 hover:text-brand hover:underline">
                        {value}
                      </a>
                    ) : (
                      value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            <Button
              href={appleDevice ? mapLinks.apple : mapLinks.google}
              target="_blank"
              rel="noreferrer noopener"
              variant="outline"
              className="mt-6"
            >
              {appleDevice ? 'Open in Apple Maps' : 'Open in Google Maps'}
            </Button>
          </div>
          <iframe
            title={`Map showing ${settings.address}`}
            src={mapLinks.embed}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
            className="h-[360px] w-full rounded-panel border border-line lg:h-full lg:min-h-[460px]"
          />
        </div>
      </section>
    </div>
  )
}
