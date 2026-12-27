import { defineStore } from 'pinia'
import type { CartItem } from '~/types/cart'
import type { Product, UserCartsResponse } from '~/types/dummyjson'
import type { CartCookie } from '~/utils/cart'

const THIRTY_DAYS_IN_SECONDS = 60 * 60 * 24 * 30
/** Au-delà, on n'attend plus l'API : la connexion ne doit pas rester bloquée */
const MERGE_TIMEOUT_MS = 8000

/** Stock actuel d'un produit ; 0 s'il n'existe plus dans l'API */
async function fetchStock(productId: number): Promise<number> {
  try {
    const { stock } = await $fetch<Pick<Product, 'stock'>>(`${API_BASE}/products/${productId}`, {
      query: { select: 'stock' },
      timeout: MERGE_TIMEOUT_MS,
    })
    return stock
  } catch (error) {
    if ((error as { statusCode?: number }).statusCode === 404) return 0
    throw error
  }
}

/**
 * Store du panier.
 *
 * Persistance par cookie (useCookie) : le cookie est envoyé au serveur à chaque
 * requête, donc le panier est présent dès le rendu serveur (pas de "flash" de
 * panier vide). Limite de 4 Ko : on ne stocke que [idProduit, quantité].
 * Titres, prix et stocks sont rechargés depuis l'API : on ne fait jamais
 * confiance à un prix stocké chez le client.
 */
export const useCartStore = defineStore('cart', () => {
  const cookieOptions = {
    maxAge: THIRTY_DAYS_IN_SECONDS,
    sameSite: 'lax' as const,
    path: '/',
  }
  const cartCookie = useCookie<CartCookie>(CART_COOKIE, {
    ...cookieOptions,
    default: () => [],
  })
  const promoCookie = useCookie<string>('champa_promo', { ...cookieOptions, default: () => '' })

  const items = computed<CartItem[]>(() => parseCartCookie(cartCookie.value))
  const count = computed<number>(() => cartCount(items.value))
  const promoCode = computed<string>(() =>
    typeof promoCookie.value === 'string' ? promoCookie.value : '',
  )

  /** Résultat de la fusion à la connexion, affiché et annoncé par le layout */
  const mergeMessage = ref<string | null>(null)

  function save(next: CartItem[]): void {
    cartCookie.value = serializeCart(next)
  }

  /** Ajoute au panier. Retourne un message si le stock limite l'ajout, sinon null. */
  function add(productId: number, stock: number, quantity = 1): string | null {
    const update = addToCart(items.value, productId, quantity, stock)
    save(update.items)
    return update.message
  }

  /** Change la quantité (0 = suppression). Retourne un message si le stock la limite. */
  function setQuantity(productId: number, quantity: number, stock: number): string | null {
    const update = setCartQuantity(items.value, productId, quantity, stock)
    save(update.items)
    return update.message
  }

  function remove(productId: number): void {
    save(removeFromCart(items.value, productId))
  }

  function clear(): void {
    save([])
  }

  /**
   * Ajoute au panier les articles du compte, juste après la connexion.
   * Les paniers DummyJSON ne contiennent pas le stock : on le demande par produit.
   * En cas d'échec, le panier de l'invité reste intact et la connexion n'est pas annulée.
   */
  async function mergeAccountCart(userId: number): Promise<void> {
    mergeMessage.value = null
    try {
      const { carts } = await $fetch<UserCartsResponse>(`${API_BASE}/carts/user/${userId}`, {
        timeout: MERGE_TIMEOUT_MS,
      })
      const account = carts.flatMap((cart) =>
        cart.products.map(({ id, quantity }) => ({ productId: id, quantity })),
      )
      const ids = [...new Set([...items.value, ...account].map((item) => item.productId))]
      const stocks = await Promise.all(ids.map(async (id) => [id, await fetchStock(id)] as const))

      const guest = items.value
      const merged = mergeCarts(guest, account, Object.fromEntries(stocks))
      save(merged)
      mergeMessage.value = describeMerge(guest, account, merged)
    } catch {
      mergeMessage.value =
        'Le panier de votre compte n’a pas pu être récupéré. Vos articles actuels sont conservés.'
    }
  }

  function dismissMergeMessage(): void {
    mergeMessage.value = null
  }

  function applyPromoCode(code: string): void {
    promoCookie.value = code.trim()
  }

  function removePromoCode(): void {
    promoCookie.value = ''
  }

  return {
    items,
    count,
    promoCode,
    mergeMessage,
    mergeAccountCart,
    dismissMergeMessage,
    add,
    setQuantity,
    remove,
    clear,
    applyPromoCode,
    removePromoCode,
  }
})
