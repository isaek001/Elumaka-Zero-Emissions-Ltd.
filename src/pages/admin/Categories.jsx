import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PencilSimple, Plus, SquaresFour, Trash } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useToast } from '../../context/ToastContext'
import { categorySchema, validate } from '../../lib/schemas'
import { formatNumber } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Input, Select, Textarea, Toggle } from '../../components/ui/Form'
import { ConfirmDialog, Modal } from '../../components/ui/Modal'
import { EmptyState, ErrorState, InlineNotice, LoadingBlock } from '../../components/ui/States'
import { TableShell, Th, Td, TableRow, TableEmpty } from '../../components/admin/Table'
import { ImageDropzone } from '../../components/admin/ImageDropzone'
import { ProductImage } from '../../components/commerce/Primitives'

const EMPTY = {
  name: '',
  description: '',
  parentId: '',
  imageUrl: '',
  sortOrder: 0,
  isActive: true,
}

export default function Categories() {
  const toast = useToast()
  const { data: categories, loading, error, reload } = useAsync(() => api.admin.categories(), [])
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

  const openEdit = (category) => {
    setValues({
      name: category.name ?? '',
      description: category.description ?? '',
      parentId: category.parent_id ?? '',
      imageUrl: category.image_url ?? '',
      sortOrder: category.sort_order ?? 0,
      isActive: Boolean(category.is_active),
    })
    setErrors({})
    setFormError('')
    setEditor({ mode: 'edit', category })
  }

  const update = (key) => (event) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const submit = async (event) => {
    event.preventDefault()
    setFormError('')
    const result = validate(categorySchema, values)
    if (!result.success) {
      setErrors(result.errors)
      return
    }
    setSaving(true)
    try {
      await api.admin.saveCategory({
        ...result.data,
        id: editor?.category?.id,
      })
      toast.success(editor?.mode === 'edit' ? 'Category updated.' : 'Category created.')
      setEditor(null)
      reload()
    } catch (saveError) {
      setFormError(saveError.message || 'The category could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!confirmDelete) return
    setDeleting(true)
    try {
      await api.admin.deleteCategory(confirmDelete.id)
      toast.success('Category deleted.')
      setConfirmDelete(null)
      reload()
    } catch (deleteError) {
      toast.error(deleteError.message || 'The category could not be deleted.')
      setConfirmDelete(null)
    } finally {
      setDeleting(false)
    }
  }

  const parentName = (category) =>
    (categories ?? []).find((item) => item.id === category.parent_id)?.name ?? null

  const parentOptions = (categories ?? []).filter((item) => item.id !== editor?.category?.id)

  return (
    <div>
      <PageHeader
        title="Categories"
        description="Organise the catalogue into shoppable categories shown in the store navigation."
        actions={
          <Button icon={Plus} onClick={openCreate}>
            Add category
          </Button>
        }
      />

      {loading && !categories && <LoadingBlock label="Loading categories…" />}
      {error && <ErrorState title="Could not load categories" message={error.message} onRetry={reload} />}

      {!error && categories && categories.length === 0 && !loading ? (
        <EmptyState
          icon={SquaresFour}
          title="No categories yet"
          description="Create your first category so products can be grouped and browsed in the store."
          action={
            <Button icon={Plus} onClick={openCreate}>
              Add category
            </Button>
          }
        />
      ) : (
        !error &&
        categories && (
          <TableShell minWidth="min-w-[860px]">
            <thead>
              <tr>
                <Th>Category</Th>
                <Th>Parent</Th>
                <Th align="right">Products</Th>
                <Th align="right">Sort order</Th>
                <Th>Status</Th>
                <Th align="right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {categories.length === 0 ? (
                <TableEmpty colSpan={6}>No categories.</TableEmpty>
              ) : (
                categories.map((category) => (
                  <TableRow key={category.id}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <ProductImage
                          src={category.image_url}
                          alt={category.name}
                          className="h-11 w-11 shrink-0 rounded-md border border-line"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-small font-medium text-ink">{category.name}</p>
                          <p className="truncate text-caption text-muted">/{category.slug}</p>
                          {category.description && (
                            <p className="mt-0.5 max-w-[320px] truncate text-caption text-body">{category.description}</p>
                          )}
                        </div>
                      </div>
                    </Td>
                    <Td className="text-caption text-body">{parentName(category) ?? '—'}</Td>
                    <Td align="right" className="tnum">
                      {category.product_count > 0 ? (
                        <Link to="/admin/products" className="font-semibold text-brand-dark hover:underline">
                          {formatNumber(category.product_count)}
                        </Link>
                      ) : (
                        0
                      )}
                    </Td>
                    <Td align="right" className="tnum">
                      {category.sort_order ?? 0}
                    </Td>
                    <Td>
                      {category.is_active ? <Badge tone="success">Active</Badge> : <Badge tone="neutral">Hidden</Badge>}
                    </Td>
                    <Td align="right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(category)}
                          className="inline-flex h-8 items-center gap-1 rounded-btn border border-line px-2.5 text-caption font-semibold text-brand-dark hover:border-brand hover:bg-mint"
                        >
                          <PencilSimple size={14} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(category)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-btn border border-line text-body hover:border-danger/40 hover:text-danger"
                          aria-label={`Delete ${category.name}`}
                          title="Delete category"
                        >
                          <Trash size={15} />
                        </button>
                      </div>
                    </Td>
                  </TableRow>
                ))
              )}
            </tbody>
          </TableShell>
        )
      )}

      <Modal
        open={Boolean(editor)}
        onClose={() => (saving ? null : setEditor(null))}
        title={editor?.mode === 'edit' ? 'Edit category' : 'Add category'}
        description="Categories with active products appear in the store navigation and filters."
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditor(null)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="category-form" loading={saving}>
              {editor?.mode === 'edit' ? 'Save changes' : 'Create category'}
            </Button>
          </div>
        }
      >
        <form id="category-form" onSubmit={submit} noValidate className="space-y-4">
          {formError && <InlineNotice tone="danger">{formError}</InlineNotice>}
          <Input
            label="Category name"
            required
            value={values.name}
            onChange={update('name')}
            error={errors.name}
            placeholder="e.g. Solar Panels"
          />
          <Textarea
            label="Description"
            optional
            rows={3}
            value={values.description}
            onChange={update('description')}
            error={errors.description}
            placeholder="Short description shown on the category page."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Parent category" optional value={values.parentId} onChange={update('parentId')}>
              <option value="">None (top-level category)</option>
              {parentOptions.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
            <Input
              label="Sort order"
              type="number"
              step="1"
              value={values.sortOrder}
              onChange={update('sortOrder')}
              error={errors.sortOrder}
              hint="Lower numbers appear first."
            />
          </div>
          <div>
            <p className="field-label">
              Category image
              <span className="ml-1 text-caption font-normal text-muted">optional</span>
            </p>
            {values.imageUrl ? (
              <div className="flex items-start gap-3">
                <ProductImage
                  src={values.imageUrl}
                  alt={values.name || 'Category image'}
                  contain={false}
                  className="h-20 w-20 shrink-0 rounded-card border border-line"
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <ImageDropzone
                    multiple={false}
                    compact
                    label="Replace category image from your device"
                    buttonLabel="Replace image"
                    onUploaded={(uploaded) => {
                      if (uploaded[0]) setValues((current) => ({ ...current, imageUrl: uploaded[0].url }))
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setValues((current) => ({ ...current, imageUrl: '' }))}
                    className="text-caption font-semibold text-danger hover:underline"
                  >
                    Remove image
                  </button>
                </div>
              </div>
            ) : (
              <ImageDropzone
                multiple={false}
                label="Upload category image from your device"
                onUploaded={(uploaded) => {
                  if (uploaded[0]) setValues((current) => ({ ...current, imageUrl: uploaded[0].url }))
                }}
              />
            )}
            {errors.imageUrl && <p className="field-message">{errors.imageUrl}</p>}
          </div>
          <Toggle
            id="categoryActive"
            checked={values.isActive}
            onChange={(next) => setValues((current) => ({ ...current, isActive: next }))}
            label="Active — show this category in the store"
            description="Hidden categories keep their products but are not shown in store navigation."
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => (deleting ? null : setConfirmDelete(null))}
        onConfirm={remove}
        title="Delete this category?"
        description={
          confirmDelete
            ? confirmDelete.product_count > 0
              ? `${confirmDelete.name} still has ${confirmDelete.product_count} product(s). Move or archive them before deleting the category.`
              : `${confirmDelete.name} will be removed permanently. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete category"
        tone="danger"
        loading={deleting}
      />
    </div>
  )
}
