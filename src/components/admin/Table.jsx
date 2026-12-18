import { cn } from '../../lib/utils'

export function TableShell({ children, className, minWidth = 'min-w-[760px]' }) {
  return (
    <div className={cn('w-full overflow-x-auto rounded-card border border-line bg-white scrollbar-thin', className)}>
      <table className={cn('w-full border-collapse text-left text-small', minWidth)}>{children}</table>
    </div>
  )
}

export function Th({ children, className, align = 'left', ...rest }) {
  return (
    <th
      scope="col"
      className={cn(
        'whitespace-nowrap border-b border-line bg-surface px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.04em] text-muted',
        align === 'right' && 'text-right',
        align === 'center' && 'text-center',
        className,
      )}
      {...rest}
    >
      {children}
    </th>
  )
}

export function Td({ children, className, align = 'left', ...rest }) {
  return (
    <td
      className={cn(
        'border-b border-line/70 px-3 py-3 align-middle text-ink',
        align === 'right' && 'text-right',
        align === 'center' && 'text-center',
        className,
      )}
      {...rest}
    >
      {children}
    </td>
  )
}

export function TableRow({ children, className, ...rest }) {
  return (
    <tr className={cn('transition-colors hover:bg-mint/30', className)} {...rest}>
      {children}
    </tr>
  )
}

export function TableEmpty({ colSpan, children }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-10 text-center text-small text-muted">
        {children}
      </td>
    </tr>
  )
}

export function Toolbar({ children, className }) {
  return <div className={cn('mb-3 flex flex-wrap items-center gap-2', className)}>{children}</div>
}
