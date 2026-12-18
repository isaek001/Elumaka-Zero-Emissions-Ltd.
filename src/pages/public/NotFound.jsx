import { Link } from 'react-router-dom'
import { ArrowLeft, MagnifyingGlass, Sun } from '@phosphor-icons/react'
import { Button } from '../../components/ui/Button'

export default function NotFound() {
  return (
    <div className="page-container flex min-h-[70vh] flex-col items-center justify-center py-16 text-center">
      <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-mint text-brand">
        <Sun size={32} weight="duotone" aria-hidden="true" />
      </span>
      <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-brand-dark">Error 404</p>
      <h1 className="mt-2 text-[28px] font-bold leading-tight tracking-[-0.02em] text-ink md:text-[34px]">
        We could not find that page
      </h1>
      <p className="mt-2 max-w-md text-small leading-relaxed text-body">
        The page may have been moved, renamed or never existed. Let's get you back to the solar catalogue.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5">
        <Button to="/" icon={ArrowLeft}>
          Back to home
        </Button>
        <Button to="/shop" variant="secondary" icon={MagnifyingGlass}>
          Browse products
        </Button>
      </div>
      <p className="mt-5 text-caption text-muted">
        Need help?{' '}
        <Link to="/contact" className="font-semibold text-brand-dark hover:underline">
          Contact support
        </Link>
      </p>
    </div>
  )
}
