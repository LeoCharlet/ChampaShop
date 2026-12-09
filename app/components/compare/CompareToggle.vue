<script setup lang="ts">
const props = defineProps<{
  productId: number
  /** Nom du produit, lu par les lecteurs d'écran (plusieurs boutons « Comparer » par page) */
  productTitle: string
}>()

const compare = useCompareStore()
const pressed = computed(() => compare.has(props.productId))
</script>

<template>
  <!-- Bouton bascule : même libellé, l'état est porté par aria-pressed -->
  <button
    type="button"
    class="compare-toggle"
    :aria-pressed="pressed"
    @click="compare.toggle(productId)"
  >
    <span class="box" aria-hidden="true">{{ pressed ? '✓' : '+' }}</span>
    Comparer<span class="sr-only"> {{ productTitle }}</span>
  </button>
</template>

<style scoped>
.compare-toggle {
  position: relative;
  z-index: 1; /* au-dessus du lien étendu de la carte produit */
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.35rem 0.7rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: var(--color-surface);
  color: inherit;
  font: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
}

.compare-toggle:hover {
  border-color: var(--color-primary);
}

.compare-toggle:focus-visible {
  outline: 3px solid var(--color-accent);
  outline-offset: 2px;
}

.compare-toggle[aria-pressed='true'] {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-primary-contrast);
}

.box {
  display: inline-grid;
  place-items: center;
  width: 1.1rem;
  height: 1.1rem;
  border: 1px solid currentColor;
  border-radius: 4px;
  font-size: 0.8rem;
  line-height: 1;
}
</style>
