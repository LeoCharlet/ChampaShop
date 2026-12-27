<script setup lang="ts">
import type { PlacedOrder } from '~/types/checkout'

defineProps<{ order: PlacedOrder }>()
</script>

<template>
  <div class="confirmation">
    <p class="number">
      Commande n° <strong>{{ order.id }}</strong>
    </p>
    <p>Merci {{ order.details.name }}, votre commande est enregistrée.</p>
    <dl>
      <div>
        <dt>Total</dt>
        <dd>{{ formatCents(order.totalCents) }}</dd>
      </div>
      <div>
        <dt>Paiement</dt>
        <dd>{{ PAYMENT_LABELS[order.payment] }} (fictif)</dd>
      </div>
      <div>
        <dt>Livraison</dt>
        <dd>
          {{ order.details.address }}, {{ order.details.postalCode }} {{ order.details.city }}
        </dd>
      </div>
    </dl>
    <NuxtLink to="/produits" class="btn">Retour au catalogue</NuxtLink>
  </div>
</template>

<style scoped>
.confirmation {
  max-width: 34rem;
  padding: 1.5rem;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
}

.number {
  margin-top: 0;
  font-size: 1.3rem;
}

dl {
  margin: 0 0 1.5rem;
}

dl div {
  display: flex;
  gap: 0.75rem;
  padding: 0.25rem 0;
}

dt {
  min-width: 6rem;
  font-weight: 700;
}

dd {
  margin: 0;
}
</style>
