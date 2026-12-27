import { defineStore } from 'pinia'
import type { OrderRequest, PaymentMethod, PlacedOrder, ShippingDetails } from '~/types/checkout'
import type { AddCartResponse, UserProfile } from '~/types/dummyjson'

/**
 * Données de la commande en cours.
 *
 * Gardées en mémoire (Pinia) : « Retour » et le bouton précédent du navigateur les
 * conservent. Volontairement PAS dans un cookie ni dans localStorage : adresse et
 * téléphone sont des données personnelles. Elles sont donc perdues au rechargement.
 */
export const useCheckoutStore = defineStore('checkout', () => {
  const auth = useAuthStore()
  const cart = useCartStore()

  const details = ref<ShippingDetails>(emptyShipping())
  const payment = ref<PaymentMethod | null>(null)
  const order = ref<PlacedOrder | null>(null)
  const ownerId = ref<number | null>(null)
  const prefilled = ref(false)

  const hasDetails = computed<boolean>(() => validateShipping(details.value).success)

  /** À l'ouverture du tunnel : efface les données si l'utilisateur a changé */
  function start(userId: number): void {
    if (ownerId.value === userId) return
    ownerId.value = userId
    details.value = emptyShipping()
    payment.value = null
    order.value = null
    prefilled.value = false
  }

  /**
   * Pré-remplit depuis GET /auth/me, une seule fois : un champ vidé exprès le reste.
   * Appelé côté navigateur, pour ne pas écrire l'adresse dans le HTML.
   */
  async function prefill(): Promise<void> {
    if (prefilled.value) return
    prefilled.value = true
    try {
      details.value = prefillShipping(details.value, await auth.authFetch<UserProfile>('/auth/me'))
    } catch {
      prefilled.value = false // simple confort : l'utilisateur peut remplir lui-même
    }
  }

  /** POST /carts/add. Le panier n'est vidé qu'après la réponse : une erreur ne perd rien. */
  async function placeOrder({ lines, totalCents, payment: method }: OrderRequest): Promise<void> {
    const response = await auth.authFetch<AddCartResponse>('/carts/add', {
      method: 'POST',
      body: {
        userId: ownerId.value,
        products: lines.map(({ productId, quantity }) => ({ id: productId, quantity })),
      },
    })
    order.value = {
      id: response.id,
      totalCents,
      payment: method,
      details: { ...details.value },
    }
    cart.clear()
    cart.removePromoCode()
    payment.value = null
  }

  return { details, payment, order, ownerId, prefilled, hasDetails, start, prefill, placeOrder }
})
