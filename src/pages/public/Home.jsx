import { useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  CaretLeft,
  CaretRight,
  CheckCircle,
  CreditCard,
  EnvelopeSimple,
  Headphones,
  Leaf,
  MapPin,
  Package,
  Phone,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Sparkle,
  Sun,
  Truck,
} from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useRevealAll } from '../../hooks/useReveal'
import { useSettings } from '../../context/SettingsContext'
import { cn, formatNaira } from '../../lib/utils'
import { ProductGrid } from '../../components/commerce/ProductCard'
import { CardSkeleton, ErrorState } from '../../components/ui/States'
import { Button } from '../../components/ui/Button'
import { SectionHeader } from '../../components/ui/Card'

const BENEFITS = [
  {
    title: 'Live stock, clearly shown',
    text: 'Every product page displays current inventory from the catalogue, so you know what is available before you pay.',
  },
  {
    title: 'Verified Paystack payments',
    text: 'Payments are confirmed on our backend and recorded against your order before it is reviewed for approval.',
  },
  {
    title: 'Batch-level shipping',
    text: 'Large orders can travel in separate batches, with per-unit quantities you can follow from your account.',
  },
  {
    title: 'Collection you can confirm',
    text: 'Choose a collection location at checkout, then wait for the ready-for-pickup status before you travel.',
  },
  {
    title: 'Genuine specifications',
    text: 'Technical details, warranty terms and pricing come from the product record — never from inflated marketing copy.',
  },
  {
    title: 'Support beyond the cart',
    text: 'System sizing advice, installation, maintenance and repair carried out by qualified solar technicians.',
  },
]

const PROCESS_STEPS = [
  {
    step: '01',
    icon: ShoppingCart,
    title: 'Choose your components',
    text: 'Compare genuine panels, inverters, batteries and accessories using live stock and full specifications.',
    tags: ['Live stock', 'Full specs', 'Naira pricing'],
  },
  {
    step: '02',
    icon: CreditCard,
    title: 'Pay securely with Paystack',
    text: 'Card, bank transfer and USSD payments are verified on our backend before an order is marked as paid.',
    tags: ['Paystack', 'Server-verified', 'Instant record'],
  },
  {
    step: '03',
    icon: ShieldCheck,
    title: 'Order review & approval',
    text: 'Our team checks every paid order, then approves it for shipping or follows up if anything needs attention.',
    tags: ['Admin review', 'Status updates', 'Notifications'],
  },
  {
    step: '04',
    icon: Truck,
    title: 'Delivery, pickup & records',
    text: 'Follow each shipping batch, collect from your chosen location and see every collected unit in your account.',
    tags: ['Tracked batches', 'Partial shipments', 'Collection record'],
  },
]

const WHY_ICONS = [Package, ShieldCheck, Truck, MapPin, CheckCircle, Headphones]

function splitHeroTitle(title) {
  const words = String(title ?? '').trim().split(/\s+/).filter(Boolean)
  if (words.length < 4) return [words.join(' ')]
  const mid = Math.ceil(words.length / 2)
  return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')]
}

export default function Home() {
  const { settings } = useSettings()
  const mainRef = useRef(null)
  const { data, loading, error, reload } = useAsync(async () => {
    const [categories, featured, offers, bestSellers, newArrivals, services, filterOptions] = await Promise.all([
      api.catalog.listCategories(),
      api.catalog.listProducts({ featured: true, pageSize: 8 }),
      api.catalog.listProducts({ onOffer: true, pageSize: 4 }),
      api.catalog.listProducts({ bestSellers: true, pageSize: 4 }),
      api.catalog.listProducts({ newArrivals: true, pageSize: 4 }),
      api.catalog.listServices(),
      api.catalog.getFilterOptions(),
    ])
    return {
      categories,
      featured: featured.items,
      offers: offers.items,
      bestSellers: bestSellers.items.filter((product) => Number(product.sold_count) > 0),
      newArrivals: newArrivals.items,
      services,
      brands: filterOptions?.brands ?? [],
    }
  }, [])

  // Re-scan for reveal elements once data resolves (they mount after loading).
  useRevealAll(mainRef, [loading, data])

  if (error) {
    return (
      <div className="page-container py-16">
        <ErrorState
          title="We could not load the storefront"
          message="Please check your connection and try again."
          onRetry={reload}
        />
      </div>
    )
  }

  const categories = data?.categories ?? []
  const services = data?.services ?? []
  const featured = data?.featured ?? []
  const offers = data?.offers ?? []
  const newArrivals = data?.newArrivals ?? []
  const bestSellers = data?.bestSellers ?? []
  const brands = data?.brands ?? []
  const testimonials = Array.isArray(settings.testimonials) ? settings.testimonials : []

  const totalProducts = categories.reduce((sum, category) => sum + Number(category.product_count ?? 0), 0)
  const hubCount = Array.isArray(settings.collection_locations) ? settings.collection_locations.length : 0
  const countFor = (slug) => categories.find((category) => category.slug === slug)?.product_count ?? 0

  const heroTitleLines = splitHeroTitle(settings.hero?.title ?? 'Solar power you can plan around')
  const heroSubtitle =
    settings.hero?.subtitle ??
    'Genuine panels, inverters and batteries with clear specifications, verified payments and tracked delivery to your collection point.'
  const heroCtaLabel = settings.hero?.cta_label ?? 'Shop solar products'
  const heroCtaLink = settings.hero?.cta_link ?? '/shop'

  return (
    <div ref={mainRef}>
      {/* ------------------------------------------------------------------ */}
      {/* 1 · HERO — full-bleed dusk photography, gold display type          */}
      {/* ------------------------------------------------------------------ */}
      <section className="relative -mt-14 flex min-h-[100svh] flex-col overflow-hidden bg-night lg:-mt-[76px]">
        <img
          src="/hero-dusk.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full scale-105 object-cover animate-hero-zoom"
        />
        <div className="absolute inset-0 bg-[#0d2119]/40" aria-hidden="true" />
        <div
          className="absolute inset-0 bg-gradient-to-b from-[#081711]/70 via-transparent to-[#0b1f17]/94"
          aria-hidden="true"
        />
        <div
          className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-[#0b1f17]/92 via-[#0b1f17]/38 to-transparent"
          aria-hidden="true"
        />

        <div className="page-container relative z-10 flex flex-1 flex-col items-center justify-center pb-44 pt-32 text-center sm:pb-56 sm:pt-36 lg:pb-64 lg:pt-44">
          <span className="pill pill-glass animate-fade-in [animation-delay:60ms]">
            <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden="true" />
            Verified Paystack payments
            <span className="h-1 w-1 rounded-full bg-cream/40" aria-hidden="true" />
            Nationwide collection
          </span>

          <h1 className="mt-7 max-w-5xl font-display text-[clamp(2.7rem,7.4vw,6.2rem)] font-semibold leading-[0.94] tracking-[-0.05em]">
            {heroTitleLines.map((line, index) => (
              <span
                key={line}
                className={cn(
                  'animate-hero-line block bg-gradient-to-b from-[#F2FAEE] via-[#CFE6C7] to-[#9AC4A5] bg-clip-text text-transparent',
                  index === 0 ? '[animation-delay:120ms]' : '[animation-delay:260ms]',
                )}
              >
                {line}
              </span>
            ))}
          </h1>

          <p className="mt-6 max-w-xl animate-fade-in text-[14px] leading-relaxed text-cream/80 [animation-delay:520ms] sm:text-[15px]">
            {heroSubtitle}
          </p>

          <div className="mt-8 flex animate-fade-in flex-col items-center gap-3 [animation-delay:640ms] sm:flex-row">
            <Button
              to={heroCtaLink}
              variant="light"
              size="lg"
              className="h-12 min-w-[196px] rounded-full px-7"
              iconRight={ArrowRight}
            >
              {heroCtaLabel}
            </Button>
            <Button
              to="/services"
              variant="outline-light"
              size="lg"
              className="h-12 rounded-full border-cream/40 px-7"
            >
              Solar services
            </Button>
          </div>
        </div>

        {/* Giant translucent wordmark */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] flex select-none justify-center overflow-hidden"
          aria-hidden="true"
        >
          <span className="hero-wordmark animate-hero-wordmark translate-y-[17%] text-[clamp(6rem,23vw,22rem)]">
            Elumaka
          </span>
        </div>

        {/* Bottom rail */}
        <div className="page-container relative z-10 hidden items-center justify-between border-t border-cream/15 pb-5 pt-4 text-[11px] font-medium uppercase tracking-[0.18em] text-cream/55 lg:flex">
          <span className="flex items-center gap-2">
            <Sun size={14} className="text-gold" /> Elumaka Zero Emissions Ltd.
          </span>
          <span>Panels · Inverters · Batteries · Services</span>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* 2 · WHY CHOOSE — big statement left, copy right, 3×2 benefit grid  */}
      {/* ------------------------------------------------------------------ */}
      <section className="bg-cream py-16 md:py-24 lg:py-28">
        <div className="page-container">
          <div className="reveal grid items-end gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
            <div>
              <p className="eyebrow mb-5 inline-flex items-center gap-2.5">
                <span className="h-px w-6 bg-brand-dark" aria-hidden="true" />
                Why Elumaka
              </p>
              <h2 className="font-display text-[36px] font-semibold leading-[0.98] tracking-[-0.045em] text-ink sm:text-[48px] lg:text-[60px]">
                Why Choose
                <br />
                Elumaka Zero
                <br />
                Emissions?
              </h2>
            </div>
            <p className="max-w-lg text-[14.5px] leading-relaxed text-body lg:pb-2 lg:text-[15.5px]">
              Buying solar should feel as dependable as the system itself. From the specification sheet to the
              collection record, every step of an Elumaka order is visible in your account — real stock, verified
              payments, tracked batches and support from qualified technicians.
            </p>
          </div>

          <div className="mt-12 grid gap-x-10 gap-y-9 border-t border-ink/15 pt-10 sm:grid-cols-2 lg:mt-16 lg:grid-cols-3 lg:gap-x-14">
            {BENEFITS.map((benefit, index) => {
              const Icon = WHY_ICONS[index] ?? CheckCircle
              return (
                <article key={benefit.title} className="reveal group" style={{ transitionDelay: `${index * 60}ms` }}>
                  <div className="flex items-center gap-2.5">
                    <Icon size={17} weight="bold" className="text-brand-dark" aria-hidden="true" />
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-muted tnum">
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-[21px] font-semibold leading-tight tracking-[-0.03em] text-ink">
                    {benefit.title}
                  </h3>
                  <p className="mt-2.5 max-w-sm text-[13.5px] leading-relaxed text-body">{benefit.text}</p>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* 3 · FEATURED PRODUCTS + OFFERS — real catalogue                    */}
      {/* ------------------------------------------------------------------ */}
      <section className="border-y border-line bg-paper py-16 md:py-24">
        <div className="page-container">
          <div className="reveal">
            <SectionHeader
              eyebrow="Shop the catalogue"
              title="Solar equipment, ready to install"
              description="Featured panels, inverters, batteries and accessories. Every listing shows current price, genuine specifications and live stock."
              action={
                <Link
                  to="/shop"
                  className="group inline-flex items-center gap-2 border-b border-ink/30 pb-1 text-small font-semibold text-ink transition-colors hover:border-ink"
                >
                  View all products
                  <ArrowRight size={15} weight="bold" className="transition-transform group-hover:translate-x-1" />
                </Link>
              }
            />
          </div>
          {loading ? (
            <CardSkeleton count={4} />
          ) : (
            <ProductGrid products={featured.slice(0, 8)} />
          )}

          {offers.length > 0 && (
            <div className="mt-16 border-t border-line pt-12">
              <div className="reveal mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="eyebrow mb-2.5">Special offers</p>
                  <h3 className="font-display text-[28px] font-semibold leading-tight tracking-[-0.035em] text-ink md:text-[36px]">
                    Current discounts
                  </h3>
                  <p className="mt-2 max-w-xl text-small text-body">
                    Only genuine markdowns are shown — compare the current price with the previous price.
                  </p>
                </div>
                <Link
                  to="/shop?offer=true"
                  className="group inline-flex items-center gap-2 text-small font-semibold text-brand-dark hover:text-ink"
                >
                  All offers
                  <ArrowRight size={14} weight="bold" className="transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
              <ProductGrid products={offers} />
            </div>
          )}
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* 4 · OUR SOLAR SOLUTIONS — image-backed band, 4 sharp cards         */}
      {/* ------------------------------------------------------------------ */}
      <section className="relative overflow-hidden bg-night py-16 md:py-24">
        <img
          src="/solutions-bg.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-night/55" aria-hidden="true" />
        <div
          className="absolute inset-0 bg-gradient-to-b from-night/70 via-night/25 to-night/85"
          aria-hidden="true"
        />

        <div className="page-container relative z-10">
          <div className="reveal mx-auto max-w-2xl text-center">
            <p className="eyebrow-light mb-4">What we supply</p>
            <h2 className="font-display text-[34px] font-semibold leading-[1.02] tracking-[-0.045em] text-cream sm:text-[46px] lg:text-[56px]">
              Our Solar Solutions
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-[14px] leading-relaxed text-cream/75">
              Four core categories cover a complete solar system — from generation and storage to the inverters and
              accessories that keep it running.
            </p>
          </div>

          {loading ? (
            <div className="mt-10 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="skeleton h-[320px] bg-night-soft" />
              ))}
            </div>
          ) : (
            <div className="mt-10 grid gap-3 md:grid-cols-2 xl:grid-cols-4 lg:mt-14">
              {categories.map((category, index) => {
                const dark = index === 1
                return (
                  <div
                    key={category.id}
                    className="reveal h-full"
                    style={{ transitionDelay: `${index * 80}ms` }}
                  >
                    <Link
                      to={`/category/${category.slug}`}
                      className={cn(
                        'group relative flex h-full min-h-[300px] flex-col justify-between overflow-hidden p-6 transition-all duration-300 hover:-translate-y-1.5 md:min-h-[360px] md:p-7',
                        dark
                          ? 'border border-cream/15 bg-night text-cream shadow-[0_24px_60px_rgba(0,0,0,0.35)]'
                          : 'bg-paper text-ink shadow-[0_18px_50px_rgba(0,0,0,0.22)]',
                      )}
                    >
                    <div>
                      <span
                        className={cn(
                          'text-[11px] font-semibold tracking-[0.18em] tnum',
                          dark ? 'text-gold' : 'text-muted',
                        )}
                      >
                        0{index + 1}
                      </span>
                      <h3 className="mt-3 max-w-[11ch] font-display text-[24px] font-semibold leading-[1.02] tracking-[-0.035em] md:text-[27px]">
                        {category.name}
                      </h3>
                    </div>

                    <div>
                      <p
                        className={cn(
                          'text-[13px] leading-relaxed',
                          dark ? 'text-cream/70' : 'text-body',
                        )}
                      >
                        {category.description}
                      </p>
                      <p
                        className={cn(
                          'mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] tnum',
                          dark ? 'text-gold' : 'text-muted',
                        )}
                      >
                        {category.product_count} product{category.product_count === 1 ? '' : 's'} listed
                      </p>
                      <span
                        className={cn(
                          'mt-5 inline-flex h-10 items-center gap-2 border px-4 text-[12px] font-semibold transition-colors',
                          dark
                            ? 'border-cream/35 text-cream group-hover:border-cream group-hover:bg-cream group-hover:text-ink'
                            : 'border-ink/35 text-ink group-hover:border-ink group-hover:bg-ink group-hover:text-cream',
                        )}
                      >
                        Explore Now
                        <ArrowUpRight size={14} weight="bold" />
                      </span>
                    </div>
                    </Link>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* 5 · ECO TECHNOLOGY INTEGRATION — huge split metrics                */}
      {/* ------------------------------------------------------------------ */}
      <section className="bg-cream py-16 md:py-24 lg:py-28">
        <div className="page-container">
          <div className="reveal grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-end lg:gap-16">
            <h2 className="font-display text-[34px] font-semibold leading-[0.98] tracking-[-0.045em] text-ink sm:text-[46px] lg:text-[58px]">
              Clean Energy,
              <br />
              End to End
            </h2>
            <p className="max-w-md text-[14px] leading-relaxed text-body lg:justify-self-end lg:pb-2">
              A connected catalogue and order workflow: every product, service and collection point below is live
              in the platform today — no estimates, no inflated figures.
            </p>
          </div>

          <div className="mt-12 grid items-center gap-10 md:mt-16 md:grid-cols-[1fr_auto_1fr] md:gap-12">
            <div className="reveal text-center md:text-right">
              <p className="font-display text-[64px] font-semibold leading-none tracking-[-0.055em] text-ink sm:text-[84px] lg:text-[104px]">
                {totalProducts}
                <span className="text-brand-dark">+</span>
              </p>
              <h3 className="mt-4 font-display text-[18px] font-semibold tracking-[-0.02em] text-ink">
                Solar products in the catalogue
              </h3>
              <p className="mx-auto mt-2 max-w-xs text-[13px] leading-relaxed text-body md:ml-auto md:mr-0">
                Panels, inverters, batteries and accessories, each with manufacturer specifications and live stock.
              </p>
            </div>

            <div className="relative hidden h-full min-h-[240px] items-center justify-center md:flex" aria-hidden="true">
              <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-ink/15" />
              <span className="relative flex h-16 w-16 items-center justify-center rounded-full border border-ink/20 bg-cream text-ink">
                <Leaf size={26} weight="regular" />
              </span>
            </div>

            <div className="reveal text-center md:text-left">
              <p className="font-display text-[64px] font-semibold leading-none tracking-[-0.055em] text-ink sm:text-[84px] lg:text-[104px]">
                {hubCount}
                <span className="text-brand-dark">+</span>
              </p>
              <h3 className="mt-4 font-display text-[18px] font-semibold tracking-[-0.02em] text-ink">
                Collection locations across Nigeria
              </h3>
              <p className="mx-auto mt-2 max-w-xs text-[13px] leading-relaxed text-body md:ml-0 md:mr-auto">
                Pickup points you select at checkout, with instructions and ready-for-pickup confirmation in your
                account.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* 6 · SIMPLE PROCESS — horizontal step cards with pill tags          */}
      {/* ------------------------------------------------------------------ */}
      <section className="border-y border-line bg-paper py-16 md:py-24">
        <div className="page-container">
          <div className="reveal mb-9 flex flex-wrap items-end justify-between gap-5 md:mb-12">
            <div>
              <p className="eyebrow mb-4">How it works</p>
              <h2 className="max-w-2xl font-display text-[32px] font-semibold leading-[1.0] tracking-[-0.045em] text-ink sm:text-[42px] lg:text-[52px]">
                Simple Process. Maximum Efficiency.
              </h2>
            </div>
            <p className="max-w-sm text-[14px] leading-relaxed text-body">
              Four clear stages take your order from catalogue to collection, with a record at every step.
            </p>
          </div>

          <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 xl:grid-cols-4">
            {PROCESS_STEPS.map(({ step, icon: Icon, title, text, tags }, index) => {
              const dark = index === 1
              return (
                <article
                  key={step}
                  style={{ transitionDelay: `${index * 80}ms` }}
                  className={cn(
                    'reveal flex min-h-[300px] min-w-[80%] snap-start flex-col justify-between p-6 sm:min-w-[55%] md:min-w-0 md:min-h-[330px] md:p-7',
                    dark
                      ? 'border border-night bg-night text-cream'
                      : 'border border-line bg-white text-ink',
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          'font-display text-[13px] font-semibold tracking-[0.16em] tnum',
                          dark ? 'text-gold' : 'text-muted',
                        )}
                      >
                        {step}
                      </span>
                      <Icon
                        size={22}
                        weight="regular"
                        className={cn(dark ? 'text-gold' : 'text-brand-dark')}
                        aria-hidden="true"
                      />
                    </div>
                    <h3
                      className={cn(
                        'mt-5 max-w-[13ch] font-display text-[23px] font-semibold leading-[1.05] tracking-[-0.035em] md:text-[26px]',
                        dark ? 'text-cream' : 'text-ink',
                      )}
                    >
                      {title}
                    </h3>
                    <p
                      className={cn(
                        'mt-3 text-[13px] leading-relaxed',
                        dark ? 'text-cream/70' : 'text-body',
                      )}
                    >
                      {text}
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-1.5">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className={cn(
                          'rounded-full border px-3 py-1 text-[11px] font-medium',
                          dark ? 'border-cream/25 text-cream/85' : 'border-ink/20 text-body',
                        )}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* 7 · CATALOGUE IMPACT — split image + 2×2 real counts               */}
      {/* ------------------------------------------------------------------ */}
      <section className="grid bg-[#e1ebdd] lg:grid-cols-2">
        <div className="relative min-h-[280px] overflow-hidden sm:min-h-[380px] lg:min-h-[640px]">
          <img
            src="/impact-solar.jpg"
            alt="Aerial view of rows of solar panels at a utility-scale solar farm"
            className="absolute inset-0 h-full w-full object-cover"
            loading="lazy"
          />
          <div
            className="absolute inset-0 bg-gradient-to-tr from-[#0c2119]/55 via-transparent to-[#b7d5a8]/20"
            aria-hidden="true"
          />
          <span className="pill pill-glass absolute bottom-5 left-5">
            <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden="true" />
            Live catalogue snapshot
          </span>
        </div>

        <div className="flex flex-col justify-center px-5 py-14 sm:px-10 md:px-14 md:py-16 lg:px-16 lg:py-20 xl:px-20">
          <div className="reveal">
            <p className="eyebrow mb-4">Catalogue at a glance</p>
            <h2 className="max-w-md font-display text-[34px] font-semibold leading-[1.0] tracking-[-0.045em] text-ink sm:text-[42px] lg:text-[50px]">
              What You Can
              <br />
              Order Today
            </h2>
            <p className="mt-4 max-w-md text-[13.5px] leading-relaxed text-body">
              A live look at the Elumaka catalogue. Figures update as products and services are added or archived.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-x-8 gap-y-9 sm:gap-x-12 md:mt-12">
            {[
              {
                value: countFor('solar-panels'),
                label: 'Solar panel options',
                note: 'Monocrystalline, polycrystalline, bifacial and portable modules.',
              },
              {
                value: countFor('solar-inverters'),
                label: 'Inverter options',
                note: 'Hybrid and pure sine wave inverters for homes and offices.',
              },
              {
                value: countFor('solar-batteries'),
                label: 'Battery options',
                note: 'Lithium, gel and AGM storage with published cycle ratings.',
              },
              {
                value: services.length,
                label: 'Services offered',
                note: 'Sizing, installation, maintenance and repair by technicians.',
              },
            ].map((item, index) => (
              <div key={item.label} className="reveal" style={{ transitionDelay: `${index * 70}ms` }}>
                <p className="font-display text-[40px] font-semibold leading-none tracking-[-0.045em] text-ink sm:text-[48px]">
                  {item.value}
                  {item.value > 0 && <span className="text-brand-dark">+</span>}
                </p>
                <h3 className="mt-2.5 text-[14px] font-semibold text-ink">{item.label}</h3>
                <p className="mt-1.5 max-w-[230px] text-[12.5px] leading-relaxed text-body">{item.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* 8 · BRANDS — dark band with genuine catalogue brands               */}
      {/* ------------------------------------------------------------------ */}
      {brands.length > 0 && (
        <section className="bg-night py-14 md:py-20">
          <div className="page-container">
            <div className="reveal mx-auto max-w-2xl text-center">
              <p className="eyebrow-light mb-3">Genuine brands</p>
              <h2 className="font-display text-[28px] font-semibold leading-[1.05] tracking-[-0.04em] text-cream sm:text-[36px] lg:text-[44px]">
                Trusted for Quality and Performance
              </h2>
            </div>
          </div>

          <div
            className="relative mt-10 overflow-hidden md:mt-12"
            style={{
              maskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)',
              WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent)',
            }}
          >
            <div className="marquee-track gap-3 px-3">
              {[...brands, ...brands].map((brand, index) => (
                <div
                  key={`${brand}-${index}`}
                  aria-hidden={index >= brands.length ? 'true' : undefined}
                  className="flex h-[84px] min-w-[190px] items-center justify-center border border-night-line bg-night-soft px-8 text-center md:min-w-[230px] md:px-10"
                >
                  <span className="font-display text-[20px] font-bold uppercase tracking-[-0.02em] text-cream/85 md:text-[23px]">
                    {brand}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <p className="page-container mt-8 text-center text-[12px] text-cream/45">
            Brand names shown are product brands currently listed in the Elumaka catalogue.
          </p>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* 9 · SERVICES — support beyond the product                          */}
      {/* ------------------------------------------------------------------ */}
      <section className="bg-cream py-16 md:py-24">
        <div className="page-container">
          <div className="reveal">
            <SectionHeader
              eyebrow="Solar services"
              title="Support beyond the product"
              description="Sizing, installation, maintenance and repair carried out by qualified technicians."
              action={
                <Link
                  to="/services"
                  className="group inline-flex items-center gap-2 border-b border-ink/30 pb-1 text-small font-semibold text-ink transition-colors hover:border-ink"
                >
                  All services
                  <ArrowRight size={15} weight="bold" className="transition-transform group-hover:translate-x-1" />
                </Link>
              }
            />
          </div>

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="skeleton h-[360px]" />
              ))}
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {services.slice(0, 4).map((service, index) => (
                <div
                  key={service.id}
                  className="reveal h-full"
                  style={{ transitionDelay: `${index * 70}ms` }}
                >
                  <article className="group flex h-full flex-col overflow-hidden rounded-card border border-line bg-white transition-colors duration-200 hover:border-ink/50">
                  <div className="img-zoom relative aspect-[4/3] overflow-hidden border-b border-line">
                    <img
                      src={index % 2 === 0 ? '/service-installation.jpg' : '/service-maintenance.jpg'}
                      alt=""
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-paper/95 px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink">
                      Service
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="font-display text-[19px] font-semibold leading-tight tracking-[-0.025em] text-ink">
                      {service.title}
                    </h3>
                    <p className="mt-2 flex-1 text-[13px] leading-relaxed text-body">{service.summary}</p>
                    {Number(service.price_from) > 0 && (
                      <p className="mt-4 text-caption text-muted">
                        From{' '}
                        <span className="font-display text-[15px] font-semibold text-ink tnum">
                          {formatNaira(service.price_from)}
                        </span>
                      </p>
                    )}
                    <Link
                      to="/services"
                      className="mt-4 inline-flex items-center gap-1.5 border-t border-line pt-4 text-[12px] font-semibold text-ink transition-colors hover:text-brand-dark"
                    >
                      Request this service
                      <ArrowRight size={13} weight="bold" className="transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                  </article>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* 10 · NEW ARRIVALS + BEST SELLERS (only when real data exists)      */}
      {/* ------------------------------------------------------------------ */}
      {newArrivals.length > 0 && (
        <section className="border-t border-line bg-paper py-16 md:py-20">
          <div className="page-container">
            <div className="reveal">
              <SectionHeader
                eyebrow="New arrivals"
                title="Recently added to the catalogue"
                description="The newest listings in the Elumaka product record."
              />
            </div>
            <ProductGrid products={newArrivals.slice(0, 4)} />
          </div>
        </section>
      )}

      {bestSellers.length > 0 && (
        <section className="border-t border-line bg-cream py-16 md:py-20">
          <div className="page-container">
            <div className="reveal">
              <SectionHeader
                eyebrow="Best selling"
                title="Popular with our customers"
                description="Ranked by verified paid purchases."
              />
            </div>
            <ProductGrid products={bestSellers} />
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* 11 · TESTIMONIALS — only when real testimonials are configured     */}
      {/* ------------------------------------------------------------------ */}
      {testimonials.length > 0 && (
        <TestimonialBand testimonials={testimonials} />
      )}

      {/* ------------------------------------------------------------------ */}
      {/* 12 · FAQ                                                           */}
      {/* ------------------------------------------------------------------ */}
      <section className="border-t border-line bg-cream py-16 md:py-24">
        <div className="page-container grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <div className="reveal reveal-left">
            <p className="eyebrow mb-4">Support</p>
            <h2 className="font-display text-[34px] font-semibold leading-[1.0] tracking-[-0.045em] text-ink sm:text-[42px] lg:text-[50px]">
              Frequently asked
              <br />
              questions
            </h2>
            <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-body">
              Can&apos;t find an answer? Our team is available {settings.support_hours}.
            </p>
            <div className="mt-7 space-y-3">
              <a
                href={`tel:${settings.phone}`}
                className="flex items-center gap-3 text-[14px] text-ink transition-colors hover:text-brand-dark"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-ink/20">
                  <Phone size={15} weight="bold" />
                </span>
                <span className="tnum font-medium">{settings.phone}</span>
              </a>
              <a
                href={`mailto:${settings.email}`}
                className="flex items-center gap-3 text-[14px] text-ink transition-colors hover:text-brand-dark"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-ink/20">
                  <EnvelopeSimple size={15} weight="bold" />
                </span>
                <span className="font-medium">{settings.email}</span>
              </a>
            </div>
            <Button to="/contact" variant="secondary" className="mt-7" icon={Sparkle}>
              Contact support
            </Button>
          </div>

          <div className="reveal reveal-right border-t border-ink/15">
            {(settings.faqs ?? []).map((faq) => (
              <details key={faq.q} className="group border-b border-ink/15">
                <summary className="flex cursor-pointer items-center justify-between gap-4 py-5 font-display text-[16px] font-semibold leading-snug tracking-[-0.015em] text-ink transition-colors hover:text-brand-dark md:text-[17px]">
                  {faq.q}
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-ink/20 text-ink transition-colors group-open:border-ink group-open:bg-ink group-open:text-cream">
                    <Plus
                      size={15}
                      weight="bold"
                      className="transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-open:rotate-45"
                      aria-hidden="true"
                    />
                  </span>
                </summary>
                <p className="max-w-2xl pb-6 pr-10 text-[14px] leading-relaxed text-body">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* 13 · CTA — line-art solar CTA banner                               */}
      {/* ------------------------------------------------------------------ */}
      <section className="relative overflow-hidden border-t border-line bg-[#e3eddf]">
        <Sun
          size={560}
          weight="thin"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-ink/[0.07]"
          aria-hidden="true"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-between px-6 text-[11px] font-semibold uppercase tracking-[0.24em] text-ink/25 md:px-12" aria-hidden="true">
          <span>Clean</span>
          <span>Reliable</span>
          <span>Renewable</span>
        </div>
        <div className="page-container relative z-10 flex flex-col items-center py-16 text-center md:py-24">
          <p className="eyebrow mb-4">Ready when you are</p>
          <h2 className="max-w-4xl font-display text-[36px] font-semibold leading-[0.98] tracking-[-0.05em] text-ink sm:text-[50px] lg:text-[66px]">
            Ready to Embrace a
            <br />
            <span className="text-brand-dark">Greener Future?</span>
          </h2>
          <p className="mt-5 max-w-xl text-[14.5px] leading-relaxed text-body">
            Tell us what you need to power, and we will help you size the right system — or browse the catalogue and
            order the components you already know.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
            <Button to="/contact" size="lg" className="h-12 rounded-full px-8" iconRight={ArrowRight}>
              Get a Free Quote
            </Button>
            <Button to="/shop" variant="secondary" size="lg" className="h-12 rounded-full px-8">
              Browse products
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}

function TestimonialBand({ testimonials }) {
  const trackRef = useRef(null)
  const scrollBy = (direction) => {
    const track = trackRef.current
    if (!track) return
    track.scrollBy({ left: direction * Math.min(track.clientWidth * 0.8, 420), behavior: 'smooth' })
  }

  return (
    <section className="border-t border-line bg-paper py-16 md:py-24">
      <div className="page-container">
        <div className="mb-9 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-3">Customer feedback</p>
            <h2 className="font-display text-[32px] font-semibold leading-[1.0] tracking-[-0.045em] text-ink sm:text-[42px]">
              What Our Customers Say
            </h2>
          </div>
          <div className="hidden items-center gap-2 sm:flex">
            <button
              type="button"
              onClick={() => scrollBy(-1)}
              aria-label="Previous testimonials"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/25 text-ink transition-colors hover:bg-ink hover:text-cream"
            >
              <CaretLeft size={16} weight="bold" />
            </button>
            <button
              type="button"
              onClick={() => scrollBy(1)}
              aria-label="Next testimonials"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/25 text-ink transition-colors hover:bg-ink hover:text-cream"
            >
              <CaretRight size={16} weight="bold" />
            </button>
          </div>
        </div>

        <div ref={trackRef} className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2">
          {testimonials.map((testimonial, index) => {
            const dark = index % 2 === 1
            return (
              <blockquote
                key={`${testimonial.name ?? 'review'}-${index}`}
                className={cn(
                  'flex min-h-[260px] w-[84%] shrink-0 snap-start flex-col justify-between p-6 sm:w-[46%] lg:w-[31%]',
                  dark ? 'bg-night text-cream' : 'bg-[#e6efe2] text-ink',
                )}
              >
                <div>
                  <span
                    className={cn(
                      'font-display text-[40px] font-bold leading-none',
                      dark ? 'text-gold' : 'text-brand-dark',
                    )}
                    aria-hidden="true"
                  >
                    &ldquo;
                  </span>
                  <p className={cn('mt-2 text-[14px] leading-relaxed', dark ? 'text-cream/85' : 'text-body')}>
                    {testimonial.quote}
                  </p>
                </div>
                <footer className="mt-6">
                  <p className="text-[13.5px] font-semibold">{testimonial.name}</p>
                  {testimonial.location && (
                    <p className={cn('text-[12px]', dark ? 'text-cream/55' : 'text-muted')}>
                      {testimonial.location}
                    </p>
                  )}
                </footer>
              </blockquote>
            )
          })}
        </div>
      </div>
    </section>
  )
}
