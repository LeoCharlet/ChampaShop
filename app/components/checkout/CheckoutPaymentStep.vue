<script setup lang="ts">
import type { FieldError, PaymentMethod } from '~/types/checkout'

const auth = useAuthStore()
const cart = useCartStore()
const checkout = useCheckoutStore()
const { asyncProducts, lines, summary } = useCartDetails()

const methods: PaymentMethod[] = ['carte', 'virement']
const fieldErrors = ref<FieldError[]>([])
const requestError = ref<string | null>(null)
const submitting = ref(false)

async function onSubmit(): Promise<void> {
  // Évite une double commande. Le bouton n'est pas `disabled` : il perdrait le focus.
  if (submitting.value) return
  requestError.value = null
  if (!checkout.payment) {
    fieldErrors.value = [
      { fieldId: `payment-${methods[0]}`, message: 'Choisissez un mode de paiement.' },
    ]
    return
  }
  fieldErrors.value = []
  submitting.value = true
  try {
    // Prix pas encore chargés (validation très rapide) ou en erreur : on attend, sans
    // jamais envoyer une commande au montant incomplet
    if (asyncProducts.status.value !== 'success') await asyncProducts.refresh({ dedupe: 'defer' })
    if (asyncProducts.error.value || lines.value.length === 0) {
      requestError.value = 'Votre panier n’a pas pu être chargé. Réessayez dans un instant.'
      return
    }
    await checkout.placeOrder({
      lines: lines.value,
      totalCents: summary.value.totalCents,
      payment: checkout.payment,
    })
  } catch {
    // Session expirée : reconnexion puis retour ici, les données saisies sont conservées
    if (!auth.isLoggedIn) {
      await navigateTo({ path: '/connexion', query: { redirect: '/commande?etape=livraison' } })
      return
    }
    requestError.value =
      'La commande n’a pas pu être envoyée. Votre panier est conservé : vous pouvez réessayer.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="layout">
    <form class="form" novalidate @submit.prevent="onSubmit">
      <FormErrorSummary :errors="fieldErrors" />

      <section aria-labelledby="shipping-title">
        <h2 id="shipping-title">Livraison</h2>
        <p>
          Livraison standard :
          <strong>{{
            summary.shippingCents === 0 ? 'offerte' : formatCents(summary.shippingCents)
          }}</strong>
        </p>
        <address>
          {{ checkout.details.name }}<br />
          {{ checkout.details.address }}<br />
          {{ checkout.details.postalCode }} {{ checkout.details.city }}
        </address>
      </section>

      <!-- « Obligatoire » est porté par le groupe : avec required sur chaque bouton radio,
           ils seraient annoncés invalides dès l'arrivée sur l'étape -->
      <fieldset
        role="radiogroup"
        aria-required="true"
        :aria-invalid="fieldErrors.length > 0"
        :aria-describedby="fieldErrors.length > 0 ? 'payment-error' : undefined"
      >
        <legend>Mode de paiement <span class="muted">(obligatoire)</span></legend>
        <p class="muted">Paiement fictif : aucun numéro ne vous sera demandé.</p>
        <label v-for="method in methods" :key="method" class="choice">
          <input
            :id="`payment-${method}`"
            v-model="checkout.payment"
            type="radio"
            name="payment"
            :value="method"
          />
          {{ PAYMENT_LABELS[method] }}
        </label>
        <p v-if="fieldErrors.length > 0" id="payment-error" class="error">
          Choisissez un mode de paiement.
        </p>
      </fieldset>

      <!-- Toujours présente : une erreur réseau y est annoncée dès qu'elle apparaît -->
      <div aria-live="assertive">
        <p v-if="requestError" class="error">{{ requestError }}</p>
      </div>

      <div class="buttons">
        <NuxtLink
          :to="{ path: '/commande', query: { etape: 'coordonnees' } }"
          class="btn btn--ghost"
        >
          Retour
        </NuxtLink>
        <button type="submit" class="btn" :aria-disabled="submitting">
          {{ submitting ? 'Envoi en cours…' : 'Confirmer la commande' }}
        </button>
      </div>
    </form>

    <CartSummaryPanel
      :summary="summary"
      :promo-code="cart.promoCode"
      @apply-code="cart.applyPromoCode"
      @remove-code="cart.removePromoCode"
    />
  </div>
</template>

<style scoped>
.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 340px;
  align-items: start;
  gap: 1.5rem;
}

.form {
  display: grid;
  gap: 1.25rem;
}

h2,
legend {
  margin: 0 0 0.5rem;
  padding: 0;
  font-size: 1.2rem;
  font-weight: 700;
}

address {
  font-style: normal;
}

fieldset {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.muted {
  margin: 0 0 0.5rem;
  color: var(--color-muted);
  font-size: 0.9rem;
  font-weight: 400;
}

.choice {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  max-width: 20rem;
  margin-bottom: 0.5rem;
  padding: 0.7rem 0.9rem;
  border: 1px solid #8a8174;
  border-radius: var(--radius);
  background: var(--color-surface);
  cursor: pointer;
}

.choice input {
  width: 1.15rem;
  height: 1.15rem;
  accent-color: var(--color-primary);
}

.error {
  margin: 0;
  color: var(--color-danger);
  font-weight: 600;
}

.buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

@media (max-width: 900px) {
  .layout {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
