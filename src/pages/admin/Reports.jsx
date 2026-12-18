import { useMemo, useState } from 'react'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import * as XLSX from 'xlsx'
import { ChartBar, DownloadSimple, FilePdf, FileXls, Table as TableIcon } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useSettings } from '../../context/SettingsContext'
import { useToast } from '../../context/ToastContext'
import { cn, downloadBlob, fileSafe, formatDate, formatDateTime, formatNaira, formatNumber, resolveDateRange, toCsv } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { EmptyState, ErrorState, LoadingBlock } from '../../components/ui/States'
import { DateRangeFilter } from '../../components/admin/DateRangeFilter'
import { TableShell, Th, Td, TableRow, TableEmpty } from '../../components/admin/Table'

const REPORTS = [
  {
    id: 'sales',
    label: 'Sales & revenue',
    description: 'Verified payments in the selected period, with provider, order and customer.',
    dated: true,
    totalKey: 'amount',
    totalLabel: 'Verified revenue',
    totalFormat: 'money',
    columns: [
      { key: 'reference', label: 'Reference' },
      { key: 'order_number', label: 'Order' },
      { key: 'customer', label: 'Customer' },
      { key: 'provider', label: 'Provider', format: 'capitalize' },
      { key: 'amount', label: 'Amount (NGN)', format: 'money' },
      { key: 'status', label: 'Status', format: 'capitalize' },
      { key: 'date', label: 'Paid at', format: 'datetime' },
    ],
  },
  {
    id: 'orders',
    label: 'Orders',
    description: 'All orders placed in the selected period with payment, approval and totals.',
    dated: true,
    totalKey: 'total',
    totalLabel: 'Order value',
    totalFormat: 'money',
    columns: [
      { key: 'order_number', label: 'Order' },
      { key: 'customer', label: 'Customer' },
      { key: 'phone', label: 'Phone' },
      { key: 'total', label: 'Total (NGN)', format: 'money' },
      { key: 'payment_status', label: 'Payment', format: 'capitalize' },
      { key: 'approval_status', label: 'Approval', format: 'capitalize' },
      { key: 'date', label: 'Placed', format: 'datetime' },
    ],
  },
  {
    id: 'customers',
    label: 'Customers',
    description: 'Customer accounts as they stand now, with order count and lifetime verified spend.',
    dated: false,
    totalKey: 'spent',
    totalLabel: 'Lifetime verified spend',
    totalFormat: 'money',
    columns: [
      { key: 'name', label: 'Customer' },
      { key: 'email', label: 'Email' },
      { key: 'phone', label: 'Phone' },
      { key: 'registered', label: 'Registered', format: 'date' },
      { key: 'orders', label: 'Orders', format: 'number' },
      { key: 'spent', label: 'Spent (NGN)', format: 'money' },
    ],
  },
  {
    id: 'payments',
    label: 'Payments',
    description: 'All payment attempts made through Paystack and Monnify in the selected period.',
    dated: true,
    totalKey: 'amount',
    totalLabel: 'Total of all attempts',
    totalFormat: 'money',
    columns: [
      { key: 'reference', label: 'Reference' },
      { key: 'provider', label: 'Provider', format: 'capitalize' },
      { key: 'amount', label: 'Amount (NGN)', format: 'money' },
      { key: 'status', label: 'Status', format: 'capitalize' },
      { key: 'date', label: 'Initiated', format: 'datetime' },
    ],
  },
  {
    id: 'inventory',
    label: 'Inventory',
    description: 'Current stock levels, low-stock thresholds, unit prices and stock value.',
    dated: false,
    totalKey: 'value',
    totalLabel: 'Stock value',
    totalFormat: 'money',
    columns: [
      { key: 'sku', label: 'SKU' },
      { key: 'product', label: 'Product' },
      { key: 'brand', label: 'Brand' },
      { key: 'stock', label: 'Stock', format: 'number' },
      { key: 'threshold', label: 'Threshold', format: 'number' },
      { key: 'price', label: 'Unit price (NGN)', format: 'money' },
      { key: 'value', label: 'Stock value (NGN)', format: 'money' },
    ],
  },
  {
    id: 'batches',
    label: 'Shipping batches',
    description: 'Every shipping batch with load, capacity, customers and schedule.',
    dated: false,
    totalKey: 'assigned',
    totalLabel: 'Units assigned',
    totalFormat: 'number',
    columns: [
      { key: 'batch_number', label: 'Batch' },
      { key: 'name', label: 'Name' },
      { key: 'status', label: 'Status', format: 'capitalize' },
      { key: 'destination', label: 'Destination' },
      { key: 'assigned', label: 'Assigned', format: 'number' },
      { key: 'capacity', label: 'Capacity', format: 'number' },
      { key: 'customers', label: 'Customers', format: 'number' },
      { key: 'shipping_date', label: 'Ship date', format: 'date' },
      { key: 'expected_arrival', label: 'Expected arrival', format: 'date' },
    ],
  },
  {
    id: 'pickup',
    label: 'Pickup queue',
    description: 'Units on arrived or ready batches that are still waiting to be collected.',
    dated: false,
    totalKey: 'quantity',
    totalLabel: 'Units awaiting collection',
    totalFormat: 'number',
    columns: [
      { key: 'order_number', label: 'Order' },
      { key: 'customer', label: 'Customer' },
      { key: 'phone', label: 'Phone' },
      { key: 'product', label: 'Product' },
      { key: 'quantity', label: 'Qty remaining', format: 'number' },
      { key: 'batch', label: 'Batch' },
      { key: 'location', label: 'Collection location' },
    ],
  },
  {
    id: 'collections',
    label: 'Collections',
    description: 'Recorded handovers with collector, authoriser, batch and quantity.',
    dated: false,
    totalKey: 'quantity',
    totalLabel: 'Units collected',
    totalFormat: 'number',
    columns: [
      { key: 'reference', label: 'Collection reference' },
      { key: 'order_number', label: 'Order' },
      { key: 'customer', label: 'Customer' },
      { key: 'product', label: 'Product' },
      { key: 'quantity', label: 'Qty', format: 'number' },
      { key: 'collected_by', label: 'Collected by' },
      { key: 'authorised_by', label: 'Authorised by' },
      { key: 'date', label: 'Collected at', format: 'datetime' },
    ],
  },
]

function formatCell(value, format) {
  if (value === null || value === undefined || value === '') return '—'
  switch (format) {
    case 'money':
      return formatNaira(value)
    case 'number':
      return formatNumber(value)
    case 'date':
      return formatDate(value)
    case 'datetime':
      return formatDateTime(value)
    case 'capitalize':
      return String(value).replace(/_/g, ' ').replace(/^\w/, (char) => char.toUpperCase())
    default:
      return String(value)
  }
}

function exportValue(value, format) {
  if (value === null || value === undefined) return ''
  if (format === 'money' || format === 'number') return Number(value)
  if (format === 'date') return formatDate(value)
  if (format === 'datetime') return formatDateTime(value)
  if (format === 'capitalize') return formatCell(value, format)
  return value
}

function pdfValue(value, format) {
  if (value === null || value === undefined || value === '') return '—'
  if (format === 'money') return `NGN ${Number(value).toLocaleString('en-NG')}`
  return formatCell(value, format)
}

export default function Reports() {
  const toast = useToast()
  const { settings } = useSettings()
  const [type, setType] = useState('sales')
  const [range, setRange] = useState({ key: '30d', from: '', to: '' })
  const [exporting, setExporting] = useState('')

  const resolved = useMemo(() => resolveDateRange(range.key, range), [range])
  const report = REPORTS.find((item) => item.id === type) ?? REPORTS[0]

  const { data: rows, loading, error, reload } = useAsync(
    () => api.admin.report(type, resolved),
    [type, resolved.from, resolved.to],
  )

  const list = rows ?? []
  const total = useMemo(
    () => (rows ?? []).reduce((sum, row) => sum + Number(row[report.totalKey] ?? 0), 0),
    [rows, report.totalKey],
  )

  const periodLabel = `${formatDate(resolved.from)} to ${formatDate(resolved.to)}`
  const baseName = `${fileSafe(report.label)}-${fileSafe(formatDate(resolved.from, { year: 'numeric', month: '2-digit', day: '2-digit' }) || 'report')}`
  const exportColumns = report.columns

  const exportCsv = () => {
    if (!list.length) return
    const csv = toCsv(list, exportColumns.map((column) => ({ label: column.label, value: (row) => exportValue(row[column.key], column.format) })))
    downloadBlob(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' }), `${baseName}.csv`)
    toast.success(`CSV exported with ${list.length} row(s).`)
  }

  const exportExcel = () => {
    if (!list.length) return
    setExporting('excel')
    try {
      const aoa = [
        [report.label],
        [`Period: ${periodLabel}`],
        [],
        exportColumns.map((column) => column.label),
        ...list.map((row) => exportColumns.map((column) => exportValue(row[column.key], column.format))),
      ]
      const sheet = XLSX.utils.aoa_to_sheet(aoa)
      sheet['!cols'] = exportColumns.map((column) => ({ wch: Math.max(column.label.length + 2, 16) }))
      const book = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(book, sheet, 'Report')
      XLSX.writeFile(book, `${baseName}.xlsx`)
      toast.success(`Excel workbook exported with ${list.length} row(s).`)
    } catch {
      toast.error('The Excel workbook could not be created.')
    } finally {
      setExporting('')
    }
  }

  const exportPdf = () => {
    if (!list.length) return
    setExporting('pdf')
    try {
      const doc = new jsPDF({ orientation: exportColumns.length > 5 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' })
      doc.setFontSize(15)
      doc.setTextColor(20, 83, 45)
      doc.text(settings.company_name ?? 'Elumaka Zero Emissions Ltd.', 28, 34)
      doc.setFontSize(11)
      doc.setTextColor(31, 41, 55)
      doc.text(report.label, 28, 50)
      doc.setFontSize(8)
      doc.setTextColor(100, 116, 139)
      doc.text(
        `${report.dated ? `Period: ${periodLabel} · ` : ''}Generated ${formatDateTime(new Date())} · ${list.length} row(s)`,
        28,
        63,
      )
      autoTable(doc, {
        head: [exportColumns.map((column) => column.label)],
        body: list.map((row) => exportColumns.map((column) => pdfValue(row[column.key], column.format))),
        startY: 76,
        margin: { left: 28, right: 28, top: 40, bottom: 36 },
        styles: { fontSize: 7.5, cellPadding: 4, overflow: 'linebreak', textColor: [31, 41, 55] },
        headStyles: { fillColor: [22, 163, 74], textColor: 255, fontStyle: 'bold', fontSize: 7.5 },
        alternateRowStyles: { fillColor: [240, 253, 244] },
        didDrawPage: () => {
          const pageWidth = doc.internal.pageSize.getWidth()
          doc.setFontSize(7)
          doc.setTextColor(148, 163, 184)
          doc.text('Elumaka Zero Emissions Ltd. · Internal report', 28, doc.internal.pageSize.getHeight() - 18)
          doc.text(`Page ${doc.internal.getNumberOfPages()}`, pageWidth - 28, doc.internal.pageSize.getHeight() - 18, {
            align: 'right',
          })
        },
      })
      doc.save(`${baseName}.pdf`)
      toast.success(`PDF exported with ${list.length} row(s).`)
    } catch {
      toast.error('The PDF report could not be created.')
    } finally {
      setExporting('')
    }
  }

  const preview = list.slice(0, 100)
  const hasTotal = list.some((row) => row[report.totalKey] !== undefined && row[report.totalKey] !== null)

  return (
    <div>
      <PageHeader
        title="Reports"
        description="Generate operational and financial reports from real platform data and export them to PDF, Excel or CSV."
      />

      <div className="mb-4 space-y-3">
        <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {REPORTS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setType(item.id)}
              className={cn(
                'shrink-0 rounded-full border px-3 py-1.5 text-caption font-medium transition-colors',
                type === item.id
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-white text-body hover:border-brand/40 hover:text-ink',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-1.5 text-[17px] font-semibold text-ink">
              <ChartBar size={19} className="text-brand" /> {report.label}
            </h2>
            <p className="mt-0.5 max-w-2xl text-small text-body">{report.description}</p>
          </div>
          <DateRangeFilter value={range} onChange={setRange} />
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2.5 md:grid-cols-3">
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">Records in report</p>
          <p className="mt-1.5 text-[22px] font-bold leading-none text-ink tnum">{formatNumber(list.length)}</p>
        </div>
        <div className="rounded-card border border-line bg-white p-3.5">
          <p className="text-[12px] font-medium text-body">{report.totalLabel}</p>
          <p className="mt-1.5 text-[20px] font-bold leading-none text-ink tnum">
            {report.totalFormat === 'money' ? formatNaira(total) : formatNumber(total)}
          </p>
        </div>
        <div className="col-span-2 rounded-card border border-line bg-white p-3.5 md:col-span-1">
          <p className="text-[12px] font-medium text-body">Reporting period</p>
          <p className="mt-1.5 text-small font-semibold leading-tight text-ink">{periodLabel}</p>
          <p className="mt-1 text-[11px] leading-snug text-muted">
            {report.dated
              ? 'Records are filtered by their transaction date.'
              : 'Current snapshot — the date range does not filter this report.'}
          </p>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-card border border-line bg-white p-3">
        <span className="mr-1 inline-flex items-center gap-1.5 text-small font-semibold text-ink">
          <DownloadSimple size={17} className="text-brand" /> Export
        </span>
        <Button variant="secondary" size="sm" icon={FilePdf} onClick={exportPdf} disabled={!list.length} loading={exporting === 'pdf'}>
          Download PDF
        </Button>
        <Button variant="secondary" size="sm" icon={FileXls} onClick={exportExcel} disabled={!list.length} loading={exporting === 'excel'}>
          Download Excel
        </Button>
        <Button variant="secondary" size="sm" icon={TableIcon} onClick={exportCsv} disabled={!list.length}>
          Download CSV
        </Button>
        <span className="text-caption text-muted">
          {list.length ? `Exports include all ${formatNumber(list.length)} row(s).` : 'No data to export for this selection.'}
        </span>
      </div>

      {loading && !rows && <LoadingBlock label="Building report…" />}
      {error && <ErrorState title="Could not build this report" message={error.message} onRetry={reload} />}

      {!error && rows && list.length === 0 && !loading ? (
        <EmptyState
          icon={ChartBar}
          title="No data for this report"
          description={
            report.dated
              ? 'There are no matching records in the selected period. Try a wider date range.'
              : 'There is nothing to report yet. Records will appear here as the platform is used.'
          }
        />
      ) : (
        !error &&
        rows && (
          <div className={loading ? 'opacity-60 transition-opacity' : undefined}>
            <TableShell minWidth="min-w-[900px]">
              <thead>
                <tr>
                  {exportColumns.map((column) => (
                    <Th key={column.key} align={['money', 'number'].includes(column.format) ? 'right' : 'left'}>
                      {column.label}
                    </Th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.length === 0 ? (
                  <TableEmpty colSpan={exportColumns.length}>No rows.</TableEmpty>
                ) : (
                  preview.map((row, index) => (
                    <TableRow key={index}>
                      {exportColumns.map((column) => (
                        <Td
                          key={column.key}
                          align={['money', 'number'].includes(column.format) ? 'right' : 'left'}
                          className={cn('text-caption', column.format === 'money' || column.format === 'number' ? 'tnum' : '')}
                        >
                          <span className={cn(column.format === 'money' && 'text-small font-medium text-ink')}>
                            {formatCell(row[column.key], column.format)}
                          </span>
                        </Td>
                      ))}
                    </TableRow>
                  ))
                )}
              </tbody>
            </TableShell>
            {hasTotal && (
              <p className="mt-3 text-caption text-muted">
                {report.totalLabel}:{' '}
                <strong className="font-semibold text-ink tnum">
                  {report.totalFormat === 'money' ? formatNaira(total) : formatNumber(total)}
                </strong>
                {list.length > preview.length && ` · Preview shows the first ${preview.length} of ${formatNumber(list.length)} rows; exports include every row.`}
              </p>
            )}
          </div>
        )
      )}
    </div>
  )
}
