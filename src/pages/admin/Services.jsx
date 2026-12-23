import { useState } from 'react'
import { PencilSimple, Plus, Trash, Wrench } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useToast } from '../../context/ToastContext'
import { serviceSchema, validate } from '../../lib/schemas'
import { formatNaira } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Input, Textarea, Toggle } from '../../components/ui/Form'
import { ConfirmDialog, Modal } from '../../components/ui/Modal'
import { EmptyState, ErrorState, InlineNotice, LoadingBlock } from '../../components/ui/States'

const EMPTY = {
  title: '',
  summary: '',
  description: '',
  imageUrl: '',
  priceFrom: '',
  isActive: true,
}

export default function Services() {
  const toast = useToast()
  const { data: services, loading, error, reload } = useAsync(() => api.admin.services(), [])
  const [editor, setEditor] = useState(null)
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const openCreate = () => {
    setValues(EMPTY)
    setErrors({})
    setFormError('')
    setEditor({ mode: 'create' })
  }

  const openEdit = (service) => {
    setValues({
      title: service.title ?? '',
      summary: service.summary ?? '',
      description: service.description ?? '',
      imageUrl: service.image_url ?? '',
      priceFrom: Number(service.price_from) > 0 ? String(service.price_from) : '',
      isActive: Boolean(service.is_active),
    })
    setErrors({})
    setFormError('')
    setEditor({ mode: 'edit', service })
  }

  const update = (key) => (event) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const submit = async (event) => {
    event.preventDefault()
    setFormError('')
    const result = validate(serviceSchema, values)
    if (!result.success) {
      setErrors(result.errors)
      return
    }
    setSaving(true)
    try {
      await api.admin.saveService({
        ...result.data,
        id: editor?.service?.id,
      })
      toast.success(editor?.mode === 'edit' ? 'Service updated.' : 'Service created.')
      setEditor(null)
      reload()
    } catch (saveError) {
      setFormError(saveError.message || 'The service could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!confirmDelete) return
    setDeleting(true)
    try {
      await api.admin.deleteService(confirmDelete.id)
      toast.success('Service deleted.')
      setConfirmDelete(null)
      reload()
    } catch (deleteError) {
      toast.error(deleteError.message || 'The service could not be deleted.')
      setConfirmDelete(null)
    } finally {
      setDeleting(false)
    }
  }

  const list = services ?? []

  return (
    <div>
      <PageHeader
        title="Services"
        description="Installation, audit and maintenance services shown on the public Services page."
        actions={
          <Button icon={Plus} onClick={openCreate}>
            Add service
          </Button>
        }
      />

      {loading && !services && <LoadingBlock label="Loading services…" />}
      {error && <ErrorState title="Could not load services" message={error.message} onRetry={reload} />}

      {!error && services && list.length === 0 && !loading ? (
        <EmptyState
          icon={Wrench}
          title="No services yet"
          description="Add the services your team offers, such as site audits, installation or maintenance."
          action={
            <Button icon={Plus} onClick={openCreate}>
              Add service
            </Button>
          }
        />
      ) : (
        !error &&
        services && (
          <div className={loading ? 'opacity-60 transition-opacity' : undefined}>
            <div className="grid gap-3 md:grid-cols-2">
              {list.map((service) => (
                <article key={service.id} className="flex flex-col overflow-hidden rounded-card border border-line bg-white">
                  {service.image_url && (
                    <img
                      src={service.image_url}
                      alt={service.title}
                      className="aspect-[16/9] w-full border-b border-line object-cover"
                      loading="lazy"
                    />
                  )}
                  <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-[16px] font-semibold text-ink">{service.title}</h2>
                      <p className="mt-0.5 text-caption text-muted">
                        Sort order {service.sort_order ?? 0} · {service.is_active ? 'Visible on website' : 'Hidden'}
                      </p>
                    </div>
                    {service.is_active ? <Badge tone="success">Active</Badge> : <Badge tone="neutral">Hidden</Badge>}
                  </div>
                  <p className="mt-2 text-small font-medium text-body">{service.summary}</p>
                  <p className="mt-2 flex-1 text-caption leading-relaxed text-body">{service.description}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                    <p className="text-small font-semibold text-ink tnum">
                      {Number(service.price_from) > 0 ? (
                        <>
                          From {formatNaira(service.price_from)}
                          <span className="ml-1 text-caption font-normal text-muted">guide price</span>
                        </>
                      ) : (
                        <span className="text-caption font-normal text-muted">Price on request</span>
                      )}
                    </p>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(service)}
                        className="inline-flex h-8 items-center gap-1 rounded-btn border border-line px-2.5 text-caption font-semibold text-brand-dark hover:border-brand hover:bg-mint"
                      >
                        <PencilSimple size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(service)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-btn border border-line text-body hover:border-danger/40 hover:text-danger"
                        aria-label={`Delete ${service.title}`}
                        title="Delete service"
                      >
                        <Trash size={15} />
                      </button>
                    </div>
                  </div>
                  </div>
                </article>
              ))}
            </div>
            <p className="mt-3 text-caption text-muted">
              Adding or hiding a service updates the public Services page immediately. Keep guide prices clearly
              described as starting prices — final quotes depend on a site assessment.
            </p>
          </div>
        )
      )}

      <Modal
        open={Boolean(editor)}
        onClose={() => (saving ? null : setEditor(null))}
        title={editor?.mode === 'edit' ? 'Edit service' : 'Add service'}
        description="Services appear on the public Services page with a request form."
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditor(null)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="service-form" loading={saving}>
              {editor?.mode === 'edit' ? 'Save changes' : 'Create service'}
            </Button>
          </div>
        }
      >
        <form id="service-form" onSubmit={submit} noValidate className="space-y-4">
          {formError && <InlineNotice tone="danger">{formError}</InlineNotice>}
          <Input
            label="Service title"
            required
            value={values.title}
            onChange={update('title')}
            error={errors.title}
            placeholder="e.g. Solar installation"
          />
          <Input
            label="Short summary"
            required
            value={values.summary}
            onChange={update('summary')}
            error={errors.summary}
            placeholder="One line shown on the service card"
          />
          <Textarea
            label="Description"
            required
            rows={4}
            value={values.description}
            onChange={update('description')}
            error={errors.description}
            placeholder="Explain what is included and how the service is delivered."
          />
          <Input
            label="Image URL"
            optional
            value={values.imageUrl}
            onChange={update('imageUrl')}
            error={errors.imageUrl}
            placeholder="/service-high-voltage-battery.jpg"
            hint="Public path or https URL for the service card image."
          />
          <Input
            label="Starting price (₦)"
            type="number"
            min="0"
            step="1"
            optional
            value={values.priceFrom}
            onChange={update('priceFrom')}
            error={errors.priceFrom}
            hint="Leave blank to show 'Price on request'. Only enter a price your team has approved."
          />
          <Toggle
            id="serviceActive"
            checked={values.isActive}
            onChange={(next) => setValues((current) => ({ ...current, isActive: next }))}
            label="Active — show this service on the website"
            description="Hidden services remain in the admin list but are not shown to visitors."
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => (deleting ? null : setConfirmDelete(null))}
        onConfirm={remove}
        title="Delete this service?"
        description={confirmDelete ? `${confirmDelete.title} will be removed from the public Services page. This cannot be undone.` : ''}
        confirmLabel="Delete service"
        tone="danger"
        loading={deleting}
      />
    </div>
  )
}
