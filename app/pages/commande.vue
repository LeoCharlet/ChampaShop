<script setup lang="ts">
import type { CheckoutStep } from '~/types/checkout'

// Étape 2 : un invité est envoyé sur /connexion?redirect=/commande, puis revient ici
definePageMeta({ middleware: 'auth' })

const route = useRoute()
const auth = useAuthStore()
const cart = useCartStore()
const checkout = useCheckoutStore()

if (auth.user) checkout.start(auth.user.id)
onMounted(() => checkout.prefill())

// L'étape est dans l'URL : le bouton précédent du navigateur fonctionne sans code en plus
const step = computed(() =>
  resolveCheckoutStep(route.query.etape, {
    hasItems: cart.items.length > 0,
    hasDetails: checkout.hasDetails,
    hasOrder: checkout.order !== null,
  }),
)

function goTo(next: CheckoutStep, replace = false): ReturnType<typeof navigateTo> {
  return navigateTo(
    { path: '/commande', query: next === 'panier' ? {} : { etape: next } },
    { replace },
  )
}

/** Remet l'URL en accord avec l'étape affichée (étape sautée, commande terminée) */
async function syncUrl(): Promise<void> {
  if ((route.query.etape ?? 'panier') !== step.value) await goTo(step.value, true)
}
if (auth.user) await syncUrl()

const heading = ref<HTMLElement | null>(null)
useStepFocus(heading)
// L'URL est surveillée aussi : si elle restait sur une étape refusée, l'étape changerait
// toute seule pendant la saisie, dès que les coordonnées deviendraient valides
watch(
  [step, () => route.query.etape],
  async ([current], [previous]) => {
    if (current !== previous) heading.value?.focus()
    await syncUrl()
  },
  { flush: 'post' }, // après la mise à jour du titre
)

const label = computed(() => CHECKOUT_STEPS[stepNumber(step.value) - 1]?.label)
useSeoMeta({
  title: () => stepTitle(step.value),
  description: 'Commande ChampaShop.',
  robots: 'noindex',
})
</script>

<template>
  <section>
    <CheckoutSteps :current="step" />
    <h1 ref="heading" tabindex="-1">{{ label }}</h1>

    <CartEditor v-if="step === 'panier'" @removed="heading?.focus()">
      <template #actions>
        <NuxtLink :to="{ path: '/commande', query: { etape: 'coordonnees' } }" class="btn">
          Continuer vers les coordonnées
        </NuxtLink>
      </template>
    </CartEditor>
    <CheckoutAddressStep v-else-if="step === 'coordonnees'" @done="goTo('livraison')" />
    <CheckoutPaymentStep v-else-if="step === 'livraison'" />
    <CheckoutConfirmation v-else-if="checkout.order" :order="checkout.order" />
  </section>
</template>

<style scoped>
h1 {
  margin-top: 0;
}
</style>
