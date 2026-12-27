import type { AsyncData, NuxtError } from '#app'
import type { ComputedRef } from 'vue'
import type { CartLine, CartProduct, CartSummary } from '~/types/cart'

interface CartDetails {
  asyncProducts: AsyncData<CartProduct[], NuxtError | undefined>
  /** Lignes affichables : article du panier + infos à jour du produit */
  rows: ComputedRef<{ product: CartProduct; quantity: number }[]>
  /** Lignes pour le moteur de promotions et la commande */
  lines: ComputedRef<CartLine[]>
  summary: ComputedRef<CartSummary>
}

/** Panier complet (produits + montants), partagé par /panier et /commande */
export function useCartDetails(): CartDetails {
  const cart = useCartStore()
  const asyncProducts = useCartProducts(computed(() => cart.items.map((item) => item.productId)))
  const products = asyncProducts.data

  const rows = computed(() => {
    const byId = new Map(products.value.map((product) => [product.id, product]))
    return cart.items.flatMap((item) => {
      const product = byId.get(item.productId)
      return product ? [{ product, quantity: item.quantity }] : []
    })
  })
  const lines = computed(() => toCartLines(cart.items, products.value))
  const summary = computed(() => computeCart(lines.value, cart.promoCode))

  return { asyncProducts, rows, lines, summary }
}
