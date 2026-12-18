import { clsx } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// Custom font-size tokens from the @theme block. Registering them keeps
// tailwind-merge from treating `text-small`/`text-md`/… as colours and
// stripping a real colour class such as `text-white` (or the reverse).
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        {
          text: ['micro', 'caption', 'nav', 'small', 'md', 'product', 'card', 'section', 'page', 'hero', 'price', 'metric'],
        },
      ],
    },
  },
})

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

const naira = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
})

/** Format a numeric amount in Nigerian Naira. */
export function formatNaira(value) {
  const amount = Number(value ?? 0)
  if (!Number.isFinite(amount)) return '₦0'
  return naira.format(amount).replace('NGN', '₦').replace(/\s+/g, ' ').trim()
}

/** Compact amount for chart axes (e.g. ₦1.2m). */
export function formatNairaCompact(value) {
  const amount = Number(value ?? 0)
  if (Math.abs(amount) >= 1_000_000) return `₦${(amount / 1_000_000).toFixed(1)}m`
  if (Math.abs(amount) >= 1_000) return `₦${Math.round(amount / 1_000)}k`
  return `₦${amount}`
}

export function formatNumber(value) {
  return new Intl.NumberFormat('en-NG').format(Number(value ?? 0))
}

export function formatDate(value, options) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-NG', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...options,
  })
}

export function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return `${formatDate(date)} · ${date.toLocaleTimeString('en-NG', {
    hour: '2-digit',
    minute: '2-digit',
  })}`
}

export function timeAgo(value) {
  if (!value) return ''
  const date = new Date(value)
  const diff = Date.now() - date.getTime()
  if (Number.isNaN(diff)) return ''
  const minutes = Math.round(diff / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days}d ago`
  return formatDate(date)
}

export function slugify(value) {
  return String(value ?? '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80)
}

export function initials(name) {
  return String(name ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

export function truncate(value, length = 80) {
  const text = String(value ?? '')
  return text.length > length ? `${text.slice(0, length).trim()}…` : text
}

/** Discount percentage, only when a genuine higher compare-at price exists. */
export function discountPercent(price, compareAt) {
  const current = Number(price ?? 0)
  const previous = Number(compareAt ?? 0)
  if (!previous || previous <= current) return 0
  return Math.round(((previous - current) / previous) * 100)
}

export function clamp(value, min, max) {
  return Math.min(Math.max(Number(value) || 0, min), max)
}

/** Convert a date range key into concrete ISO boundaries. */
export function resolveDateRange(key, custom) {
  const now = new Date()
  const end = new Date(now)
  end.setHours(23, 59, 59, 999)
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)

  switch (key) {
    case 'today':
      break
    case '7d':
      start.setDate(start.getDate() - 6)
      break
    case '30d':
      start.setDate(start.getDate() - 29)
      break
    case '90d':
      start.setDate(start.getDate() - 89)
      break
    case 'year':
      start.setMonth(0, 1)
      break
    case 'custom': {
      if (!custom?.from || !custom?.to) return { from: start.toISOString(), to: end.toISOString() }
      const from = new Date(custom.from)
      from.setHours(0, 0, 0, 0)
      const to = new Date(custom.to)
      to.setHours(23, 59, 59, 999)
      return { from: from.toISOString(), to: to.toISOString() }
    }
    default:
      start.setDate(start.getDate() - 29)
  }
  return { from: start.toISOString(), to: end.toISOString() }
}

export function rangeDays(from, to) {
  const start = new Date(from)
  const end = new Date(to)
  const diff = Math.ceil((end - start) / 86_400_000)
  return Math.max(diff, 1)
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function csvEscape(value) {
  const text = value === null || value === undefined ? '' : String(value)
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function toCsv(rows, columns) {
  const header = columns.map((c) => csvEscape(c.label)).join(',')
  const body = rows
    .map((row) => columns.map((c) => csvEscape(c.value(row))).join(','))
    .join('\n')
  return `${header}\n${body}`
}

export function fileSafe(value) {
  return String(value ?? 'export')
    .replace(/[^a-z0-9-_]+/gi, '-')
    .toLowerCase()
}

export function pluralize(count, singular, plural = `${singular}s`) {
  return `${formatNumber(count)} ${Number(count) === 1 ? singular : plural}`
}
