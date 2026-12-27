<script setup lang="ts">
import type { FieldError } from '~/types/checkout'

const props = defineProps<{ errors: FieldError[] }>()

const box = ref<HTMLElement | null>(null)
const titleId = useId()

// Un nouveau tableau est reçu à chaque envoi invalide : le récapitulatif prend le focus,
// donc le lecteur d'écran le lit et Tab mène directement aux liens
watch(
  () => props.errors,
  async (errors) => {
    if (errors.length === 0) return
    await nextTick()
    box.value?.focus()
  },
)

function focusField(fieldId: string): void {
  document.getElementById(fieldId)?.focus()
}
</script>

<template>
  <div
    v-if="errors.length > 0"
    ref="box"
    class="summary"
    role="group"
    tabindex="-1"
    :aria-labelledby="titleId"
  >
    <h2 :id="titleId">
      {{ errors.length > 1 ? `${errors.length} erreurs à corriger` : '1 erreur à corriger' }}
    </h2>
    <ul>
      <li v-for="error in errors" :key="error.fieldId">
        <a :href="`#${error.fieldId}`" @click.prevent="focusField(error.fieldId)">
          {{ error.message }}
        </a>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.summary {
  padding: 1rem 1.25rem;
  background: var(--color-surface);
  border: 2px solid var(--color-danger);
  border-radius: var(--radius);
}

.summary h2 {
  margin: 0 0 0.5rem;
  font-size: 1.1rem;
}

.summary ul {
  margin: 0;
  padding-left: 1.25rem;
}

.summary a {
  color: var(--color-danger);
  font-weight: 600;
}
</style>
