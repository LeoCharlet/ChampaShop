<script setup lang="ts">
import type { CheckoutStep } from '~/types/checkout'

const props = defineProps<{ current: CheckoutStep }>()

const auth = useAuthStore()

const steps = computed(() =>
  CHECKOUT_STEPS.map((step, index) => ({
    ...step,
    number: index + 1,
    isCurrent: step.id === props.current,
    // Déjà connecté : l'étape Connexion est faite, même depuis l'étape Panier
    isDone:
      index + 1 < stepNumber(props.current) ||
      (step.id === 'connexion' && props.current !== 'connexion' && auth.isLoggedIn),
  })),
)
</script>

<template>
  <nav aria-label="Étapes de la commande">
    <ol class="steps">
      <li
        v-for="step in steps"
        :key="step.id"
        class="step"
        :aria-current="step.isCurrent ? 'step' : undefined"
      >
        <span class="number" aria-hidden="true">{{ step.isDone ? '✓' : step.number }}</span>
        {{ step.label }}
        <span v-if="step.isDone" class="sr-only">(terminée)</span>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.steps {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
  margin: 0 0 1.5rem;
  padding: 0;
  list-style: none;
}

.step {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--color-muted);
}

.number {
  display: grid;
  place-items: center;
  width: 1.75rem;
  height: 1.75rem;
  border: 2px solid currentColor;
  border-radius: 50%;
  font-size: 0.9rem;
  font-weight: 700;
}

.step[aria-current='step'] {
  color: var(--color-text);
  font-weight: 700;
}

.step[aria-current='step'] .number {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-primary-contrast);
}
</style>
