import { useParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { api } from '../../data'
import { ProductListing } from './ProductListing'
import { EmptyState } from '../../components/ui/States'
import { Button } from '../../components/ui/Button'
import { useShopBase } from '../../hooks/useShopBase'

export default function CategoryPage() {
  const { slug } = useParams()
  const shopBase = useShopBase()
  const [category, setCategory] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    api.catalog
      .listCategories()
      .then((categories) => {
        if (active) setCategory(categories.find((item) => item.slug === slug) ?? null)
      })
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [slug])

  if (loading) {
    return (
      <div className="page-container py-8">
        <div className="skeleton mb-3 h-7 w-64" />
        <div className="skeleton mb-6 h-4 w-96 max-w-full" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="skeleton aspect-[3/4] rounded-card" />
          ))}
        </div>
      </div>
    )
  }

  if (!category) {
    return (
      <div className="page-container py-12">
        <EmptyState
          title="Category not found"
          description="This category may have been renamed or removed. Browse the full catalogue instead."
          action={<Button to={`${shopBase}/shop`}>Browse all products</Button>}
        />
      </div>
    )
  }

  return (
    <ProductListing
      lockedCategory={category.slug}
      title={category.name}
      description={category.description}
    />
  )
}
