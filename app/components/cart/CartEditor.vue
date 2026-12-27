<script setup lang="ts">
import type { CartProduct } from '~/types/cart'

/** `removed` : une ligne a disparu, la page doit replacer le focus clavier */
const emit = defineEmits<{ removed: [] }>()

const cart = useCartStore()
const { asyncProducts, rows, summary } = useCartDetails()
const { data: products, status, error, refresh } = asyncProducts

/** Message par ligne (ex. stock insuffisant) */
const lineMessages = ref<Record<number, string>>({})
const removedMessage = ref('')

function updateQuantity(product: CartProduct, quantity: number): void {
  const message = cart.setQuantity(product.id, quantity, product.stock)
  lineMessages.value = { ...lineMessages.value, [product.id]: message ?? '' }
  if (!cart.items.some((item) => item.productId === product.id)) announceRemoval(product)
}

function removeLine(product: CartProduct): void {
  cart.remove(product.id)
  announceRemoval(product)
}

function announceRemoval(product: CartProduct): void {
  removedMessage.value = `${product.title} a été retiré du panier.`
  emit('removed')
}

// Si le stock a baissé depuis l'ajout, on ramène la quantité au stock disponible
watch(
  products,
  (loaded) => {
    for (const product of loaded) {
      const item = cart.items.find((cartItem) => cartItem.productId === product.id)
      if (item && item.quantity > product.stock) {
        const message = cart.setQuantity(product.id, item.quantity, product.stock)
        lineMessages.value = { ...lineMessages.value, [product.id]: message ?? '' }
      }
    }
  },
  { immediate: true },
)
</script>

<template>
  <div>
    <p class="sr-only" role="status">{{ removedMessage }}</p>

    <div v-if="cart.items.length === 0" class="feedback">
      <p>Votre panier est vide.</p>
      <NuxtLink to="/produits" class="btn">Découvrir le catalogue</NuxtLink>
    </div>

    <div v-else-if="error" class="feedback" role="alert">
      <p>Impossible de charger votre panier. Vérifiez votre connexion puis réessayez.</p>
      <button type="button" class="btn" @click="refresh()">Réessayer</button>
    </div>

    <p v-else-if="status === 'pending' && rows.length === 0" class="feedback" role="status">
      Chargement du panier…
    </p>

    <div v-else class="cart-layout">
      <ul class="lines" aria-label="Articles du panier">
        <CartLineItem
          v-for="row in rows"
          :key="row.product.id"
          :product="row.product"
          :quantity="row.quantity"
          :message="lineMessages[row.product.id] || null"
          @update:quantity="updateQuantity(row.product, $event)"
          @remove="removeLine(row.product)"
        />
      </ul>

      <div>
        <CartSummaryPanel
          :summary="summary"
          :promo-code="cart.promoCode"
          @apply-code="cart.applyPromoCode"
          @remove-code="cart.removePromoCode"
        />
        <!-- Bouton pour continuer, différent selon la page -->
        <div v-if="rows.length > 0" class="actions"><slot name="actions" /></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cart-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  align-items: start;
  gap: 1.5rem;
}

.lines {
  display: grid;
  gap: 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.actions {
  display: grid;
  margin-top: 1rem;
}

.feedback {
  padding: 3rem 1rem;
  text-align: center;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
}

@media (max-width: 900px) {
  .cart-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
