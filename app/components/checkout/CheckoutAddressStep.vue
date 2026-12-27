<script setup lang="ts">
import type { FieldError, ShippingDetails } from '~/types/checkout'
import type { ShippingErrors } from '~/utils/checkout'

const emit = defineEmits<{ done: [] }>()

const checkout = useCheckoutStore()
const isReady = useIsReady()
const errors = ref<ShippingErrors>({})
const summary = ref<FieldError[]>([])

function onSubmit(): void {
  const result = validateShipping(checkout.details)
  if (result.success) {
    checkout.details = result.details
    emit('done')
    return
  }
  errors.value = result.errors
  // Même ordre que les champs à l'écran
  summary.value = (Object.keys(checkout.details) as (keyof ShippingDetails)[]).flatMap((field) => {
    const message = result.errors[field]
    return message ? [{ fieldId: field, message }] : []
  })
}
</script>

<template>
  <!-- novalidate : nos messages en français remplacent les bulles du navigateur -->
  <!-- post : sans JavaScript, un formulaire « get » écrirait la saisie dans l'URL -->
  <form class="form" method="post" novalidate @submit.prevent="onSubmit">
    <FormErrorSummary :errors="summary" />

    <FormField
      id="name"
      v-model="checkout.details.name"
      label="Nom complet"
      autocomplete="name"
      :error="errors.name"
    />
    <FormField
      id="address"
      v-model="checkout.details.address"
      label="Adresse"
      autocomplete="street-address"
      :error="errors.address"
    />
    <FormField
      id="postalCode"
      v-model="checkout.details.postalCode"
      label="Code postal"
      autocomplete="postal-code"
      inputmode="numeric"
      hint="5 chiffres"
      :error="errors.postalCode"
    />
    <FormField
      id="city"
      v-model="checkout.details.city"
      label="Ville"
      autocomplete="address-level2"
      :error="errors.city"
    />
    <FormField
      id="phone"
      v-model="checkout.details.phone"
      label="Téléphone"
      autocomplete="tel"
      type="tel"
      inputmode="tel"
      :error="errors.phone"
    />

    <div class="buttons">
      <NuxtLink to="/commande" class="btn btn--ghost">Retour</NuxtLink>
      <button type="submit" class="btn" :disabled="!isReady">Continuer vers la livraison</button>
    </div>
  </form>
</template>

<style scoped>
.form {
  display: grid;
  gap: 1.1rem;
  max-width: 34rem;
}

.buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 0.5rem;
}
</style>
