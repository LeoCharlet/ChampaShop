import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ProductCard from '~/components/product/ProductCard.vue'
import type { ProductSummary } from '~/types/dummyjson'

const product: ProductSummary = {
  id: 42,
  title: 'Mascara',
  price: 9.99,
  discountPercentage: 0,
  rating: 4.5,
  thumbnail: 'https://cdn.dummyjson.com/x.png',
  category: 'beauty',
}

// Non-régression issue #18 : la carte doit transmettre l'état du catalogue à la fiche
describe('ProductCard', () => {
  it('ajoute les filtres du catalogue au lien vers la fiche', async () => {
    const card = await mountSuspended(ProductCard, {
      props: { product, catalogQuery: { category: 'beauty', page: '2' } },
    })
    expect(card.find('a').attributes('href')).toBe('/produits/42?category=beauty&page=2')
  })

  it('garde un lien simple sans état de catalogue', async () => {
    const card = await mountSuspended(ProductCard, { props: { product } })
    expect(card.find('a').attributes('href')).toBe('/produits/42')
  })
})
