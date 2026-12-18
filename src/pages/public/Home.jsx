import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle,
  Lightning,
  Plus,
  ShieldCheck,
  Sparkle,
  Sun,
  Truck,
  Wrench,
  MapPin,
  Phone,
  EnvelopeSimple,
  Quotes,
  Star,
  Clock,
  CreditCard,
  Package,
  Headphones,
} from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useRevealAll } from '../../hooks/useReveal'
import { useSettings } from '../../context/SettingsContext'
import { formatNaira } from '../../lib/utils'
import { ProductGrid } from '../../components/commerce/ProductCard'
import { CardSkeleton, ErrorState } from '../../components/ui/States'
import { Button } from '../../components/ui/Button'
import { SectionHeader } from '../../components/ui/Card'
import { ProductImage } from '../../components/commerce/Primitives'

export default function Home() {
  const { settings } = useSettings()
  const mainRef = useRef(null)
  const { data, loading, error, reload } = useAsync(async () => {
    const [categories, featured, bestSellers, newArrivals, offers, services] = await Promise.all([
      api.catalog.listCategories(),
      api.catalog.listProducts({ featured: true, pageSize: 8 }),
      api.catalog.listProducts({ bestSellers: true, pageSize: 8 }),
      api.catalog.listProducts({ newArrivals: true, pageSize: 4 }),
      api.catalog.listProducts({ onOffer: true, pageSize: 4 }),
      api.catalog.listServices(),
    ])
    return {
      categories,
      featured: featured.items,
      bestSellers: bestSellers.items.filter((product) => Number(product.sold_count) > 0),
      newArrivals: newArrivals.items,
      offers: offers.items,
      services,
    }
  }, [])

  // Re-scan for reveal elements once data resolves (they mount after loading).
  useRevealAll(mainRef, [loading, data])

  if (error) {
    return (
      <div className="page-container py-12">
        <ErrorState
          title="We could not load the storefront"
          message="Please check your connection and try again."
          onRetry={reload}
        />
      </div>
    )
  }

  return (
    <div ref={mainRef} className="page-enter">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-mint via-mint/80 to-soft/30">
        {/* Decorative blobs */}
        <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-fresh/20 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-20 top-1/2 h-72 w-72 rounded-full bg-brand/5 blur-2xl" aria-hidden="true" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-48 w-48 rounded-full bg-soft/40 blur-2xl" aria-hidden="true" />

        <div className="page-container relative grid items-center gap-8 py-10 md:py-14 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
          <div className="animate-slide-up">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/15 bg-white px-3.5 py-1.5 text-[11px] font-semibold text-brand-dark shadow-card animate-fade-in">
              <Sun size={13} weight="fill" className="text-brand" /> Solar panels · Inverters · Batteries
            </span>

            <h1 className="mt-4 text-[32px] font-bold leading-[1.08] tracking-[-0.03em] text-brand-deep sm:text-[40px] lg:text-[48px] xl:text-[52px]">
              {settings.hero?.title ?? 'Solar power you can plan around'}
            </h1>

            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-body sm:text-[16px]">
              {settings.hero?.subtitle}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Button to={settings.hero?.cta_link ?? '/shop'} size="lg" icon={Sun}>
                {settings.hero?.cta_label ?? 'Shop solar products'}
              </Button>
              <Button to="/services" size="lg" variant="secondary" icon={Wrench}>
                Installation services
              </Button>
            </div>

            <ul className="mt-7 grid gap-x-5 gap-y-2.5 text-[14px] text-body sm:grid-cols-2">
              {[
                'Verified Paystack & Monnify payments',
                'Real stock levels before you pay',
                'Batch-level shipment tracking',
                'Collection confirmed in your account',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle size={17} weight="fill" className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
                  <span className="leading-snug">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative animate-slide-right" style={{ animationDelay: '0.15s' }}>
            <div className="overflow-hidden rounded-2xl border border-white bg-white p-2 shadow-[0_20px_60px_rgba(15,23,42,0.1)]">
              <img
                src="/hero-solar.jpg"
                alt="Aerial view of a utility-scale solar power plant array"
                className="aspect-[16/11] w-full rounded-xl object-cover"
                width="1280"
                height="880"
              />
            </div>

            {/* Floating badge */}
            <div className="absolute -bottom-4 left-6 hidden items-center gap-2.5 rounded-xl border border-white bg-white/95 px-4 py-2.5 shadow-dropdown backdrop-blur-sm animate-float-medium sm:flex">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-soft text-brand">
                <ShieldCheck size={18} weight="fill" />
              </div>
              <div>
                <p className="text-[13px] font-semibold text-ink">Verified payments</p>
                <p className="text-[11px] text-muted">Server-side confirmation</p>
              </div>
            </div>

            {/* Floating stock badge */}
            <div className="absolute -right-2 top-8 hidden items-center gap-2 rounded-xl border border-white bg-white/95 px-3 py-2 shadow-dropdown backdrop-blur-sm animate-float-slow lg:flex">
              <span className="h-2 w-2 rounded-full bg-success animate-pulse" aria-hidden="true" />
              <span className="text-[12px] font-medium text-ink">Real-time stock</span>
            </div>
          </div>
        </div>
      </section>

      {/* Trust bar */}
      <section className="border-b border-line bg-white">
        <div className="page-container grid grid-cols-2 gap-4 py-5 md:grid-cols-4 md:py-6">
          {[
            { icon: CreditCard, title: 'Secure payments', text: 'Paystack & Monnify verified' },
            { icon: Truck, title: 'Nationwide delivery', text: 'Tracked shipping batches' },
            { icon: Package, title: 'Collection points', text: 'Confirm before you travel' },
            { icon: Headphones, title: 'Expert support', text: 'Solar sizing advice included' },
          ].map(({ icon: Icon, title, text }, i) => (
            <div
              key={title}
              className="flex items-start gap-3 animate-fade-in"
              style={{ animationDelay: `${i * 0.1}s` }}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mint text-brand-dark">
                <Icon size={20} weight="fill" />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-ink">{title}</p>
                <p className="text-[12px] text-muted">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="page-container py-10 md:py-14">
        <div className="reveal">
          <SectionHeader
            eyebrow="Shop by category"
            title="Find the right solar component"
            description="Every listing shows manufacturer specifications, current price and live stock availability."
            action={
              <Link
                to="/shop"
                className="group flex items-center gap-1.5 text-small font-semibold text-brand-dark"
              >
                All products
                <ArrowRight size={14} weight="bold" className="transition-transform group-hover:translate-x-1" />
              </Link>
            }
          />
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="skeleton h-[160px] rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 stagger-children">
            {data.categories.map((category) => (
              <Link
                key={category.id}
                to={`/category/${category.slug}`}
                className="group relative overflow-hidden rounded-2xl border border-line bg-white card-interactive hover-lift"
              >
                <div className="img-zoom aspect-[4/3] w-full overflow-hidden">
                  <ProductImage
                    src={category.image_url}
                    alt={category.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" aria-hidden="true" />
                <div className="absolute bottom-0 left-0 right-0 p-3.5">
                  <p className="text-[14px] font-semibold text-white">{category.name}</p>
                  <p className="text-[12px] text-white/80 tnum">
                    {category.product_count} product{category.product_count === 1 ? '' : 's'}
                  </p>
                </div>
                <span className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-ink opacity-0 transition-all duration-200 group-hover:opacity-100">
                  <ArrowUpRight size={15} weight="bold" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Offers strip */}
      {data?.offers?.length > 0 && (
        <section className="border-y border-line bg-surface py-10 md:py-14">
          <div className="page-container">
            <div className="reveal">
              <SectionHeader
                eyebrow="Special offers"
                title="Current discounts"
                description="Only genuine markdowns are shown — compare the current price with the previous price."
                action={
                  <Link
                    to="/shop?offer=true"
                    className="group flex items-center gap-1.5 text-small font-semibold text-brand-dark"
                  >
                    All offers
                    <ArrowRight size={14} weight="bold" className="transition-transform group-hover:translate-x-1" />
                  </Link>
                }
              />
            </div>
            <div className="reveal">
              <ProductGrid products={data.offers} />
            </div>
          </div>
        </section>
      )}

      {/* Featured */}
      <section className="page-container py-10 md:py-14">
        <div className="reveal">
          <SectionHeader
            eyebrow="Featured"
            title="Selected for reliability"
            description="Products our team has chosen for specification clarity and availability."
          />
        </div>
        <div className="reveal">
          {loading ? <CardSkeleton count={4} /> : <ProductGrid products={data.featured} />}
        </div>
      </section>

      {/* Promo */}
      <section className="page-container pb-10 md:pb-14">
        <div className="reveal">
          <div className="grid gap-6 rounded-2xl border border-brand/10 bg-gradient-to-br from-soft/60 via-mint/40 to-white p-6 md:grid-cols-[1.4fr_1fr] md:items-center md:p-8">
            <div>
              <p className="eyebrow">Buying with confidence</p>
              <h2 className="mt-2 text-[24px] font-bold leading-tight text-brand-deep md:text-[28px]">
                {settings.promo?.title ?? 'Build your system with confidence'}
              </h2>
              <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-body">{settings.promo?.body}</p>
              <Button
                to={settings.promo?.cta_link ?? '/shop?offer=true'}
                className="mt-5"
                variant="primary"
                iconRight={ArrowRight}
              >
                {settings.promo?.cta_label ?? 'Browse special offers'}
              </Button>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2 md:grid-cols-1">
              {[
                { icon: ShieldCheck, title: 'Verified payments', text: 'Server-side verification before approval.' },
                { icon: Truck, title: 'Tracked batches', text: 'Know which units are on which batch.' },
                { icon: MapPin, title: 'Collection records', text: 'Every unit collected is recorded.' },
              ].map(({ icon: Icon, title, text }) => (
                <li
                  key={title}
                  className="flex items-start gap-3 rounded-xl border border-white bg-white/90 p-3.5 shadow-card"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-soft text-brand-dark">
                    <Icon size={18} weight="fill" />
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-ink">{title}</p>
                    <p className="text-[12px] text-body">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Best sellers */}
      {data?.bestSellers?.length > 0 && (
        <section className="border-y border-line bg-surface py-10 md:py-14">
          <div className="page-container">
            <div className="reveal">
              <SectionHeader
                eyebrow="Best selling"
                title="Popular with our customers"
                description="Ranked by verified paid purchases."
              />
            </div>
            <div className="reveal">
              <ProductGrid products={data.bestSellers} />
            </div>
          </div>
        </section>
      )}

      {/* Services */}
      <section className="page-container py-10 md:py-14">
        <div className="reveal">
          <SectionHeader
            eyebrow="Solar services"
            title="Support beyond the product"
            description="Sizing, installation, maintenance and repair carried out by qualified technicians."
            action={
              <Link
                to="/services"
                className="group flex items-center gap-1.5 text-small font-semibold text-brand-dark"
              >
                All services
                <ArrowRight size={14} weight="bold" className="transition-transform group-hover:translate-x-1" />
              </Link>
            }
          />
        </div>
        {loading ? (
          <div className="grid gap-4 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="skeleton h-48 rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 stagger-children">
            {data.services.slice(0, 4).map((service, i) => (
              <article
                key={service.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white card-interactive hover-lift"
              >
                <div className="img-zoom h-36 overflow-hidden">
                  <img
                    src={i % 2 === 0 ? '/service-installation.jpg' : '/service-maintenance.jpg'}
                    alt=""
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <span className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-mint px-2.5 py-0.5 text-[11px] font-semibold text-brand-dark">
                    <Wrench size={12} weight="fill" />
                    Service
                  </span>
                  <h3 className="text-[14px] font-semibold leading-snug text-ink">{service.title}</h3>
                  <p className="mt-1.5 flex-1 text-[12px] leading-relaxed text-body">{service.summary}</p>
                  {Number(service.price_from) > 0 && (
                    <p className="mt-3 text-[12px] text-muted">
                      From{' '}
                      <span className="font-semibold text-ink tnum">{formatNaira(service.price_from)}</span>
                    </p>
                  )}
                  <Link
                    to="/services"
                    className="mt-3 inline-flex items-center gap-1 text-[12px] font-semibold text-brand-dark hover:text-brand"
                  >
                    Request <ArrowRight size={12} weight="bold" className="transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Why choose */}
      <section className="border-y border-line bg-gradient-to-b from-mint/50 to-white py-10 md:py-14">
        <div className="page-container">
          <div className="reveal">
            <SectionHeader eyebrow="Why Elumaka" title="Built for real solar operations" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 stagger-children">
            {[
              {
                icon: ShieldCheck,
                title: 'Transparent information',
                text: 'Specifications, warranty and stock come from the product record — not from marketing copy.',
              },
              {
                icon: Truck,
                title: 'Partial shipments supported',
                text: 'Buy several units and track exactly which quantity is on which shipping batch.',
              },
              {
                icon: MapPin,
                title: 'Collection you can verify',
                text: 'Collection location, instructions and quantity are confirmed before you travel.',
              },
              {
                icon: Lightning,
                title: 'Secure payments',
                text: 'Paystack and Monnify payments are verified on the backend and recorded against your order.',
              },
            ].map(({ icon: Icon, title, text }) => (
              <article key={title} className="group rounded-2xl border border-line bg-white p-5 hover-lift">
                <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-soft text-brand-dark transition-colors group-hover:bg-brand group-hover:text-white">
                  <Icon size={21} weight="fill" />
                </span>
                <h3 className="text-[14px] font-semibold text-ink">{title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-body">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* New arrivals */}
      {data?.newArrivals?.length > 0 && (
        <section className="page-container py-10 md:py-14">
          <div className="reveal">
            <SectionHeader eyebrow="New arrivals" title="Recently added to the catalogue" />
          </div>
          <div className="reveal">
            <ProductGrid products={data.newArrivals} />
          </div>
        </section>
      )}

      {/* Testimonials */}
      {Array.isArray(settings.testimonials) && settings.testimonials.length > 0 && (
        <section className="page-container pb-10 md:pb-14">
          <div className="reveal">
            <SectionHeader eyebrow="Customer feedback" title="What customers say" />
          </div>
          <div className="grid gap-4 md:grid-cols-3 stagger-children">
            {settings.testimonials.map((testimonial, index) => (
              <blockquote
                key={index}
                className="relative rounded-2xl border border-line bg-white p-5 hover-lift"
              >
                <div className="mb-3 flex gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      size={15}
                      weight="fill"
                      className={i < 5 ? 'text-warning' : 'text-line'}
                    />
                  ))}
                </div>
                <p className="text-[14px] leading-relaxed text-body">{testimonial.quote}</p>
                <footer className="mt-4 flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-soft text-[13px] font-bold text-brand-dark">
                    {testimonial.name?.[0] ?? '?'}
                  </span>
                  <div>
                    <p className="text-[13px] font-semibold text-ink">{testimonial.name}</p>
                    {testimonial.location && <p className="text-[12px] text-muted">{testimonial.location}</p>}
                  </div>
                </footer>
              </blockquote>
            ))}
          </div>
        </section>
      )}

      {/* FAQs */}
      <section className="page-container pb-12">
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.4fr]">
          <div className="reveal reveal-left">
            <p className="eyebrow">Support</p>
            <h2 className="mt-2 text-[26px] font-bold leading-tight text-ink md:text-section">
              Frequently asked questions
            </h2>
            <p className="mt-2.5 text-[14px] text-body">
              Can't find an answer? Our team is available {settings.support_hours}.
            </p>
            <div className="mt-5 space-y-3">
              <a
                href={`tel:${settings.phone}`}
                className="flex items-center gap-2.5 text-[14px] text-body hover:text-brand-dark transition-colors"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-mint text-brand">
                  <Phone size={15} weight="fill" />
                </span>
                <span className="tnum font-medium">{settings.phone}</span>
              </a>
              <a
                href={`mailto:${settings.email}`}
                className="flex items-center gap-2.5 text-[14px] text-body hover:text-brand-dark transition-colors"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-mint text-brand">
                  <EnvelopeSimple size={15} weight="fill" />
                </span>
                <span className="font-medium">{settings.email}</span>
              </a>
            </div>
            <Button to="/contact" variant="secondary" className="mt-5" icon={Sparkle}>
              Contact support
            </Button>
          </div>
          <div className="reveal reveal-right divide-y divide-line rounded-2xl border border-line bg-white">
            {(settings.faqs ?? []).map((faq) => (
              <details key={faq.q} className="group px-5 py-4">
                <summary className="flex cursor-pointer items-center justify-between gap-3 text-[14px] font-medium text-ink transition-colors hover:text-brand-dark">
                  {faq.q}
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface text-muted transition-all group-open:bg-soft group-open:text-brand-dark">
                    <Plus
                      size={15}
                      weight="bold"
                      className="transition-transform duration-200 group-open:rotate-45"
                      aria-hidden="true"
                    />
                  </span>
                </summary>
                <p className="mt-3 pr-10 text-[14px] leading-relaxed text-body">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}