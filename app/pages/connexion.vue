<script setup lang="ts">
import type { FieldError } from '~/types/checkout'

const auth = useAuthStore()
const cart = useCartStore()
const route = useRoute()

const username = ref('')
const password = ref('')
/** Session courte pour tester le rafraîchissement du token */
const shortSession = ref(false)
const errorMessage = ref<string | null>(null)
const submitting = ref(false)
const isReady = useIsReady()
const missingFields = ref<FieldError[]>([])

// Étape 2 de la commande quand on vient de /commande
const isCheckout = isCheckoutRedirect(safeRedirect(route.query.redirect))
const heading = ref<HTMLElement | null>(null)
useStepFocus(heading, isCheckout)

function errorFor(fieldId: string): string | undefined {
  return missingFields.value.find((error) => error.fieldId === fieldId)?.message
}

// Déjà connecté : inutile d'afficher le formulaire
if (auth.isLoggedIn) {
  await navigateTo(safeRedirect(route.query.redirect))
}

async function onSubmit(): Promise<void> {
  missingFields.value = [
    ...(username.value.trim()
      ? []
      : [{ fieldId: 'username', message: 'Saisissez votre identifiant.' }]),
    ...(password.value ? [] : [{ fieldId: 'password', message: 'Saisissez votre mot de passe.' }]),
  ]
  if (missingFields.value.length > 0) return

  errorMessage.value = null
  submitting.value = true
  try {
    await auth.login(username.value.trim(), password.value, shortSession.value ? 1 : undefined)
    // N'échoue jamais : un problème de panier ne doit pas empêcher la connexion
    if (auth.user) await cart.mergeAccountCart(auth.user.id)
    await navigateTo(safeRedirect(route.query.redirect))
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode
    errorMessage.value =
      status === 400 || status === 401
        ? 'Identifiant ou mot de passe incorrect.'
        : 'Connexion impossible pour le moment. Réessayez plus tard.'
  } finally {
    submitting.value = false
  }
}

useSeoMeta({
  title: isCheckout ? stepTitle('connexion') : 'Connexion',
  description: 'Connectez-vous à votre compte ChampaShop.',
  robots: 'noindex',
})
</script>

<template>
  <section class="login">
    <CheckoutSteps v-if="isCheckout" current="connexion" />
    <h1 ref="heading" tabindex="-1">Connexion</h1>

    <p v-if="route.query.redirect" class="notice">Connectez-vous pour accéder à cette page.</p>

    <!-- post : sans JavaScript, un formulaire « get » écrirait la saisie dans l'URL -->
    <form class="form" method="post" novalidate @submit.prevent="onSubmit">
      <FormErrorSummary :errors="missingFields" />

      <FormField
        id="username"
        v-model="username"
        label="Identifiant"
        autocomplete="username"
        :error="errorFor('username')"
      />
      <FormField
        id="password"
        v-model="password"
        label="Mot de passe"
        type="password"
        autocomplete="current-password"
        :error="errorFor('password')"
      />

      <label class="checkbox">
        <input v-model="shortSession" type="checkbox" />
        Session de test d’1 minute (pour tester le rafraîchissement du token)
      </label>

      <p v-if="errorMessage" class="error" role="alert">{{ errorMessage }}</p>

      <button type="submit" class="btn" :disabled="submitting || !isReady">
        {{ submitting ? 'Connexion…' : 'Se connecter' }}
      </button>
    </form>

    <p class="demo">Compte de démonstration : <code>emilys</code> / <code>emilyspass</code></p>
  </section>
</template>

<style scoped>
.login {
  max-width: 420px;
  margin: 0 auto;
}

.notice {
  padding: 0.75rem 1rem;
  background: #fdf3e7;
  border-radius: var(--radius);
}

.form {
  display: grid;
  gap: 1rem;
  padding: 1.5rem;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
}

.checkbox {
  display: flex;
  gap: 0.5rem;
  align-items: flex-start;
  font-size: 0.9rem;
}

.error {
  margin: 0;
  color: var(--color-danger);
  font-weight: 600;
}

.demo {
  color: var(--color-muted);
  text-align: center;
}
</style>
