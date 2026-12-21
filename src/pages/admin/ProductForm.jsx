import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, FloppyDisk, ImageSquare, Plus, Trash } from '@phosphor-icons/react'
import { api } from '../../data'
import { useAsync } from '../../hooks/useAsync'
import { useToast } from '../../context/ToastContext'
import { productSchema, validate } from '../../lib/schemas'
import { cn, formatNaira } from '../../lib/utils'
import { PageHeader } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Checkbox, Input, Select, Textarea, Toggle } from '../../components/ui/Form'
import { EmptyState, ErrorState, InlineNotice, LoadingBlock } from '../../components/ui/States'
import { ProductImage } from '../../components/commerce/Primitives'
import { ImageDropzone } from '../../components/admin/ImageDropzone'

const IMAGE_LIBRARY = [
  { url: '/products/panel.jpg', alt: 'Solar panel close-up' },
  { url: '/products/inverter.jpg', alt: 'Solar inverter mounted on a wall' },
  { url: '/products/battery.jpg', alt: 'Solar storage battery' },
  { url: '/products/controller.jpg', alt: 'Solar charge controller' },
  { url: '/products/streetlight.jpg', alt: 'Solar street light' },
  { url: '/products/installation.jpg', alt: 'Solar panels being installed' },
]

const EMPTY_VALUES = {
  name: '',
  categoryId: '',
  brand: '',
  model: '',
  sku: '',
  price: '',
  compareAtPrice: '',
  stockQuantity: '',
  lowStockThreshold: '5',
  warranty: '',
  shortDescription: '',
  description: '',
  isActive: true,
  isFeatured: false,
}

export default function ProductForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const isEdit = Boolean(id)

  const { data, loading, error, reload } = useAsync(async () => {
    const [categories, product] = await Promise.all([
      api.admin.categories(),
      isEdit ? api.admin.getProductById(id) : Promise.resolve(null),
    ])
    return { categories, product }
  }, [id, isEdit])

  const [values, setValues] = useState(EMPTY_VALUES)
  const [specs, setSpecs] = useState([{ label: '', value: '' }])
  const [images, setImages] = useState([])
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    if (!data || hydrated) return
    if (data.product) {
      const product = data.product
      setValues({
        name: product.name ?? '',
        categoryId: product.category_id ?? '',
        brand: product.brand ?? '',
        model: product.model ?? '',
        sku: product.sku ?? '',
        price: String(product.price ?? ''),
        compareAtPrice: Number(product.compare_at_price) > 0 ? String(product.compare_at_price) : '',
        stockQuantity: String(product.stock_quantity ?? 0),
        lowStockThreshold: String(product.low_stock_threshold ?? 5),
        warranty: product.warranty ?? '',
        shortDescription: product.short_description ?? '',
        description: product.description ?? '',
        isActive: Boolean(product.is_active),
        isFeatured: Boolean(product.is_featured),
      })
      setSpecs(product.specs?.length ? product.specs.map((spec) => ({ label: spec.label, value: spec.value })) : [{ label: '', value: '' }])
      setImages(product.images?.length ? product.images.map((image) => ({ url: image.url, alt: image.alt ?? '' })) : [])
    } else if (data.categories?.length) {
      setValues((current) => ({ ...current, categoryId: current.categoryId || data.categories[0].id }))
    }
    setHydrated(true)
  }, [data, hydrated])

  const update = (key) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const updateSpec = (index, key, value) => {
    setSpecs((current) => current.map((row, rowIndex) => (rowIndex === index ? { ...row, [key]: value } : row)))
  }

  const updateImage = (index, key, value) => {
    setImages((current) => current.map((row, rowIndex) => (rowIndex === index ? { ...row, [key]: value } : row)))
  }

  const addFromLibrary = (item) => {
    setImages((current) => {
      const cleaned = current.filter((row) => row.url.trim() || row.alt.trim())
      if (cleaned.some((row) => row.url === item.url)) return cleaned.length ? cleaned : [item]
      return [...cleaned, { ...item }]
    })
  }

  const handleUploaded = (uploaded) => {
    setImages((current) => {
      const next = [...current]
      for (const item of uploaded) {
        if (next.some((row) => row.url === item.url)) continue
        const fallbackAlt = (item.name || '').replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').trim()
        next.push({ url: item.url, alt: values.name || fallbackAlt })
      }
      return next
    })
  }

  const makeMain = (index) => {
    setImages((current) => {
      if (index <= 0 || index >= current.length) return current
      const next = [...current]
      const [picked] = next.splice(index, 1)
      return [picked, ...next]
    })
  }

  const submit = async (event) => {
    event.preventDefault()
    setFormError('')
    const result = validate(productSchema, values)
    if (!result.success) {
      setErrors(result.errors)
      const first = document.querySelector('[aria-invalid="true"]')
      first?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      first?.focus?.()
      return
    }
    const cleanSpecs = specs
      .map((row) => ({ label: row.label.trim(), value: row.value.trim() }))
      .filter((row) => row.label && row.value)
    const cleanImages = images
      .map((row, index) => ({
        url: row.url.trim(),
        alt: row.alt.trim() || result.data.name,
        sort_order: index,
      }))
      .filter((row) => row.url)
    setSaving(true)
    try {
      await api.admin.saveProduct({
        ...result.data,
        id: data?.product?.id,
        specs: cleanSpecs,
        images: cleanImages,
      })
      toast.success(isEdit ? 'Product updated.' : 'Product created and added to the catalogue.')
      navigate('/admin/products')
    } catch (saveError) {
      setFormError(saveError.message || 'The product could not be saved. Please review the form and try again.')
      setSaving(false)
    }
  }

  if (loading) return <LoadingBlock label="Loading product editor…" />
  if (error) return <ErrorState title="Could not load the product editor" message={error.message} onRetry={reload} />
  if (isEdit && data && !data.product) {
    return (
      <EmptyState
        icon={ImageSquare}
        title="Product not found"
        description="This product may have been deleted."
        action={
          <Button to="/admin/products" icon={ArrowLeft}>
            Back to products
          </Button>
        }
      />
    )
  }

  const categories = data?.categories ?? []
  const previewImages = images.filter((row) => row.url.trim())
  const margin =
    Number(values.price) > 0 && Number(values.compareAtPrice) > Number(values.price)
      ? Math.round(((Number(values.compareAtPrice) - Number(values.price)) / Number(values.compareAtPrice)) * 100)
      : 0

  return (
    <div>
      <Link
        to="/admin/products"
        className="mb-3 inline-flex items-center gap-1.5 text-caption font-medium text-body hover:text-brand-dark"
      >
        <ArrowLeft size={14} /> Back to products
      </Link>

      <PageHeader
        title={isEdit ? `Edit product` : 'Add a new product'}
        description={
          isEdit
            ? 'Update pricing, stock, descriptions, images and specifications. Changes are visible in the store immediately.'
            : 'Create a product listing. Fields marked with * are required.'
        }
      />

      <form onSubmit={submit} noValidate className="grid items-start gap-5 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          {formError && <InlineNotice tone="danger">{formError}</InlineNotice>}

          <section className="rounded-card border border-line bg-white p-4 md:p-5">
            <h2 className="mb-4 text-[16px] font-semibold text-ink">Basic information</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Product name"
                required
                containerClassName="sm:col-span-2"
                value={values.name}
                onChange={update('name')}
                error={errors.name}
                placeholder="e.g. 550W Monocrystalline Solar Panel"
              />
              <Select label="Category" required value={values.categoryId} onChange={update('categoryId')} error={errors.categoryId}>
                <option value="">Select a category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
              <Input label="SKU" required value={values.sku} onChange={update('sku')} error={errors.sku} placeholder="e.g. ELM-PNL-550M" />
              <Input label="Brand / manufacturer" required value={values.brand} onChange={update('brand')} error={errors.brand} />
              <Input label="Model" optional value={values.model} onChange={update('model')} error={errors.model} />
              <Input
                label="Warranty"
                optional
                containerClassName="sm:col-span-2"
                value={values.warranty}
                onChange={update('warranty')}
                error={errors.warranty}
                placeholder="e.g. 12-year product warranty (only if confirmed by the manufacturer)"
                hint="Leave blank if warranty terms are not confirmed. Do not invent warranty coverage."
              />
              <Textarea
                label="Short description"
                optional
                rows={2}
                containerClassName="sm:col-span-2"
                value={values.shortDescription}
                onChange={update('shortDescription')}
                error={errors.shortDescription}
                maxLength={220}
                placeholder="One or two lines shown on product cards and listings."
              />
              <Textarea
                label="Full description"
                required
                rows={6}
                containerClassName="sm:col-span-2"
                value={values.description}
                onChange={update('description')}
                error={errors.description}
                placeholder="Describe the product, what it is used for and what is included."
              />
            </div>
          </section>

          <section className="rounded-card border border-line bg-white p-4 md:p-5">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-semibold text-ink">Technical specifications</h2>
                <p className="mt-0.5 text-caption text-muted">
                  Shown in the specifications table on the product page. Only publish specifications you can verify.
                </p>
              </div>
              <Button size="sm" variant="secondary" icon={Plus} onClick={() => setSpecs((current) => [...current, { label: '', value: '' }])}>
                Add row
              </Button>
            </div>
            <div className="space-y-2.5">
              {specs.map((spec, index) => (
                <div key={index} className="flex items-start gap-2">
                  <input
                    value={spec.label}
                    onChange={(event) => updateSpec(index, 'label', event.target.value)}
                    placeholder="Specification (e.g. Wattage)"
                    aria-label={`Specification ${index + 1} label`}
                    className="field w-[40%]"
                  />
                  <input
                    value={spec.value}
                    onChange={(event) => updateSpec(index, 'value', event.target.value)}
                    placeholder="Value (e.g. 550W)"
                    aria-label={`Specification ${index + 1} value`}
                    className="field flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => setSpecs((current) => (current.length === 1 ? [{ label: '', value: '' }] : current.filter((_, i) => i !== index)))}
                    aria-label="Remove specification row"
                    className="flex h-11 w-9 shrink-0 items-center justify-center rounded-btn text-muted hover:bg-danger-soft hover:text-danger"
                  >
                    <Trash size={16} />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-card border border-line bg-white p-4 md:p-5">
            <h2 className="text-[16px] font-semibold text-ink">Images</h2>
            <p className="mt-0.5 text-caption text-muted">
              Upload photos from your device or choose from the site image library. The first image is used as the main
              product photo.
            </p>

            <ImageDropzone
              className="mt-3"
              onUploaded={handleUploaded}
              label="Upload product images from your device"
            />

            {images.length > 0 ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {images.map((image, index) => (
                  <div key={`${image.url}-${index}`} className="rounded-card border border-line bg-surface/60 p-2.5">
                    <div className="relative overflow-hidden rounded-md border border-line bg-white">
                      <ProductImage
                        src={image.url}
                        alt={image.alt || values.name || 'Product image'}
                        contain={false}
                        className="aspect-[4/3] w-full"
                      />
                      {index === 0 ? (
                        <span className="absolute left-2 top-2 rounded-full bg-ink px-2 py-0.5 text-[10px] font-semibold text-cream">
                          Main photo
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => makeMain(index)}
                          className="absolute left-2 top-2 rounded-full border border-line bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-ink shadow-sm transition-colors hover:border-ink"
                        >
                          Make main
                        </button>
                      )}
                    </div>
                    <div className="mt-2 flex items-center gap-1.5">
                      <input
                        value={image.alt}
                        onChange={(event) => updateImage(index, 'alt', event.target.value)}
                        placeholder="Alt text (describe the image)"
                        aria-label={`Image ${index + 1} alt text`}
                        className="field min-w-0 flex-1"
                      />
                      <button
                        type="button"
                        onClick={() => setImages((current) => current.filter((_, i) => i !== index))}
                        aria-label={`Remove image ${index + 1}`}
                        title="Remove image"
                        className="flex h-11 w-9 shrink-0 items-center justify-center rounded-btn text-muted hover:bg-danger-soft hover:text-danger"
                      >
                        <Trash size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 rounded-card border border-dashed border-line px-3 py-4 text-center text-caption text-muted">
                No photos added yet. Upload a photo from your device or pick one from the library below.
              </p>
            )}

            <div className="mt-4 border-t border-line pt-4">
              <p className="mb-2 text-caption font-semibold uppercase tracking-wide text-muted">Image library</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {IMAGE_LIBRARY.map((item) => {
                  const selected = images.some((row) => row.url.trim() === item.url)
                  return (
                    <button
                      key={item.url}
                      type="button"
                      onClick={() => addFromLibrary(item)}
                      className={cn(
                        'group relative overflow-hidden rounded-md border-2 transition-colors',
                        selected ? 'border-brand' : 'border-line hover:border-brand/50',
                      )}
                      title={item.alt}
                    >
                      <ProductImage src={item.url} alt={item.alt} className="aspect-square w-full" />
                      {selected && (
                        <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-white">
                          ✓
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-20">
          <section className="rounded-card border border-line bg-white p-4">
            <h2 className="mb-3 text-[16px] font-semibold text-ink">Pricing</h2>
            <div className="space-y-4">
              <Input
                label="Selling price (₦)"
                type="number"
                min="0"
                step="1"
                required
                value={values.price}
                onChange={update('price')}
                error={errors.price}
                placeholder="0"
              />
              <Input
                label="Compare-at price (₦)"
                type="number"
                min="0"
                step="1"
                optional
                value={values.compareAtPrice}
                onChange={update('compareAtPrice')}
                error={errors.compareAtPrice}
                placeholder="0"
                hint={
                  margin > 0
                    ? `Shows a ${margin}% discount badge on the product. Leave blank or 0 for no discount.`
                    : 'Only set this if the product was genuinely listed at a higher price. Leave blank otherwise.'
                }
              />
            </div>
            {Number(values.price) > 0 && (
              <p className="mt-3 rounded-md bg-surface px-3 py-2 text-small text-body">
                Customer pays <strong className="font-semibold text-ink tnum">{formatNaira(values.price)}</strong>
              </p>
            )}
          </section>

          <section className="rounded-card border border-line bg-white p-4">
            <h2 className="mb-3 text-[16px] font-semibold text-ink">Stock</h2>
            <div className="space-y-4">
              <Input
                label="Stock quantity"
                type="number"
                min="0"
                step="1"
                required
                value={values.stockQuantity}
                onChange={update('stockQuantity')}
                error={errors.stockQuantity}
              />
              <Input
                label="Low-stock threshold"
                type="number"
                min="0"
                step="1"
                value={values.lowStockThreshold}
                onChange={update('lowStockThreshold')}
                error={errors.lowStockThreshold}
                hint="Products at or below this quantity show a low-stock warning."
              />
            </div>
            {isEdit && (
              <p className="mt-3 rounded-md bg-surface px-3 py-2 text-caption text-body">
                Changing stock here overwrites the recorded quantity. For restocks or corrections, use{' '}
                <Link to="/admin/inventory" className="font-semibold text-brand-dark hover:underline">
                  Inventory
                </Link>{' '}
                so the movement is logged with a reason.
              </p>
            )}
          </section>

          <section className="rounded-card border border-line bg-white p-4">
            <h2 className="mb-3 text-[16px] font-semibold text-ink">Visibility</h2>
            <div className="space-y-4">
              <Checkbox
                id="isActive"
                label="Active — visible and purchasable in the store"
                checked={values.isActive}
                onChange={update('isActive')}
              />
              <Checkbox
                id="isFeatured"
                label="Featured — highlight in featured product sections"
                checked={values.isFeatured}
                onChange={update('isFeatured')}
              />
            </div>
          </section>

          <section className="rounded-card border border-line bg-white p-4">
            <h2 className="mb-3 text-[16px] font-semibold text-ink">Preview</h2>
            {previewImages.length > 0 ? (
              <div className="grid grid-cols-2 gap-2">
                {previewImages.slice(0, 4).map((image, index) => (
                  <ProductImage
                    key={`${image.url}-${index}`}
                    src={image.url}
                    alt={image.alt || values.name || 'Product preview'}
                    className="aspect-square w-full rounded-md border border-line"
                  />
                ))}
              </div>
            ) : (
              <p className="rounded-md border border-dashed border-line px-3 py-6 text-center text-caption text-muted">
                Add an image to see a preview.
              </p>
            )}
          </section>

          <div className="flex flex-col gap-2 sm:flex-row xl:flex-col">
            <Button type="submit" size="lg" loading={saving} icon={FloppyDisk} fullWidth>
              {isEdit ? 'Save changes' : 'Create product'}
            </Button>
            <Button to="/admin/products" variant="secondary" size="lg" fullWidth>
              Cancel
            </Button>
          </div>
        </aside>
      </form>
    </div>
  )
}
