import { forwardRef, useId } from 'react'
import { WarningCircle } from '@phosphor-icons/react'
import { cn } from '../../lib/utils'

export function Field({ label, htmlFor, error, hint, required, children, className, optional }) {
  return (
    <div className={cn('w-full', className)}>
      {label && (
        <label htmlFor={htmlFor} className="field-label">
          {label}
          {required && <span className="ml-0.5 text-danger">*</span>}
          {optional && <span className="ml-1.5 text-caption font-normal text-muted">(optional)</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="field-message" role="alert">
          <WarningCircle size={14} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : (
        hint && <p className="field-hint">{hint}</p>
      )}
    </div>
  )
}

export const Input = forwardRef(function Input(
  { className, error, label, hint, id, required, optional, containerClassName, ...rest },
  ref,
) {
  const generated = useId()
  const inputId = id ?? generated
  return (
    <Field
      label={label}
      htmlFor={inputId}
      error={error}
      hint={hint}
      required={required}
      optional={optional}
      className={containerClassName}
    >
      <input
        ref={ref}
        id={inputId}
        className={cn('field', error && 'field-error', className)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : undefined}
        {...rest}
      />
    </Field>
  )
})

export const Textarea = forwardRef(function Textarea(
  { className, error, label, hint, id, required, optional, containerClassName, rows = 4, ...rest },
  ref,
) {
  const generated = useId()
  const inputId = id ?? generated
  return (
    <Field
      label={label}
      htmlFor={inputId}
      error={error}
      hint={hint}
      required={required}
      optional={optional}
      className={containerClassName}
    >
      <textarea
        ref={ref}
        id={inputId}
        rows={rows}
        className={cn('field resize-y', error && 'field-error', className)}
        aria-invalid={Boolean(error)}
        {...rest}
      />
    </Field>
  )
})

export const Select = forwardRef(function Select(
  { className, error, label, hint, id, required, optional, containerClassName, children, ...rest },
  ref,
) {
  const generated = useId()
  const inputId = id ?? generated
  return (
    <Field
      label={label}
      htmlFor={inputId}
      error={error}
      hint={hint}
      required={required}
      optional={optional}
      className={containerClassName}
    >
      <select
        ref={ref}
        id={inputId}
        className={cn('field appearance-none bg-[length:16px] pr-9', error && 'field-error', className)}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2' stroke-linecap='round'><path d='M6 9l6 6 6-6'/></svg>\")",
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right 10px center',
        }}
        aria-invalid={Boolean(error)}
        {...rest}
      >
        {children}
      </select>
    </Field>
  )
})

export function Checkbox({ label, description, id, error, className, ...rest }) {
  const generated = useId()
  const inputId = id ?? generated
  return (
    <div className={cn('flex items-start gap-2.5', className)}>
      <input
        id={inputId}
        type="checkbox"
        className="mt-0.5 h-[18px] w-[18px] shrink-0 cursor-pointer rounded border-line-strong text-brand accent-[#16a34a] focus:ring-2 focus:ring-brand/30"
        {...rest}
      />
      <div className="min-w-0">
        <label htmlFor={inputId} className="cursor-pointer text-small text-ink">
          {label}
        </label>
        {description && <p className="text-caption text-muted">{description}</p>}
        {error && (
          <p className="mt-1 flex items-center gap-1 text-caption font-medium text-danger">
            <WarningCircle size={13} weight="fill" aria-hidden="true" /> {error}
          </p>
        )}
      </div>
    </div>
  )
}

export function Toggle({ checked, onChange, label, description, id }) {
  const generated = useId()
  const inputId = id ?? generated
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <label htmlFor={inputId} className="cursor-pointer text-small font-medium text-ink">
          {label}
        </label>
        {description && <p className="mt-0.5 text-caption text-muted">{description}</p>}
      </div>
      <button
        id={inputId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-6 w-11 shrink-0 rounded-full border transition-colors duration-150',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 focus-visible:ring-offset-2',
          checked ? 'border-brand bg-brand' : 'border-line-strong bg-line',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-[18px] w-[18px] rounded-full bg-white shadow-sm transition-transform duration-150',
            checked ? 'translate-x-[22px]' : 'translate-x-0.5',
          )}
        />
      </button>
    </div>
  )
}
