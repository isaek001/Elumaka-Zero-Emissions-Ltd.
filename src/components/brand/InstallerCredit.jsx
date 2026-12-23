import { SealCheck } from '@phosphor-icons/react'
import { ACCREDITED_INSTALLER } from '../../lib/constants'
import { cn } from '../../lib/utils'

/** Names the accredited installation partner, with their own RC number. */
export function InstallerCredit({ className }) {
  return (
    <section
      className={cn('flex items-center gap-4 border-y border-line py-6 md:gap-5', className)}
      aria-label={ACCREDITED_INSTALLER.role}
    >
      <SealCheck size={44} weight="fill" className="shrink-0 text-brand" aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-[15px] text-body">{ACCREDITED_INSTALLER.role}</p>
        <p className="mt-0.5 font-display text-[21px] font-bold leading-tight tracking-[-0.015em] text-ink md:text-[26px]">
          {ACCREDITED_INSTALLER.name} <span className="whitespace-nowrap tnum">(RC {ACCREDITED_INSTALLER.rc})</span>
        </p>
      </div>
    </section>
  )
}
