<script setup lang="ts">
const props = defineProps<{
  id: string
  label: string
  autocomplete: string
  type?: 'text' | 'tel' | 'password'
  inputmode?: 'numeric' | 'tel'
  hint?: string
  error?: string
}>()

const model = defineModel<string>({ required: true })

/** L'aide et l'erreur sont lues avec le champ */
const describedBy = computed(
  () =>
    [props.hint && `${props.id}-hint`, props.error && `${props.id}-error`]
      .filter(Boolean)
      .join(' ') || undefined,
)
</script>

<template>
  <div class="field">
    <label :for="id">{{ label }} <span class="required">(obligatoire)</span></label>
    <p v-if="hint" :id="`${id}-hint`" class="hint">{{ hint }}</p>
    <!-- aria-invalid toujours écrit : sinon « required » fait annoncer un champ vide
         comme invalide avant même l'envoi du formulaire -->
    <input
      :id="id"
      v-model="model"
      :name="id"
      :type="type ?? 'text'"
      :inputmode="inputmode"
      :autocomplete="autocomplete"
      required
      :aria-invalid="Boolean(error)"
      :aria-describedby="describedBy"
    />
    <p v-if="error" :id="`${id}-error`" class="error">{{ error }}</p>
  </div>
</template>

<style scoped>
.field {
  display: grid;
  gap: 0.3rem;
}

.field label {
  font-weight: 600;
}

.required,
.hint {
  color: var(--color-muted);
  font-size: 0.9rem;
  font-weight: 400;
}

.field p {
  margin: 0;
}

.field input {
  width: 100%;
  padding: 0.6rem 0.75rem;
  border: 1px solid #8a8174;
  border-radius: var(--radius);
  background: var(--color-surface);
  color: inherit;
  font: inherit;
}

.field input[aria-invalid='true'] {
  border: 2px solid var(--color-danger);
}

.field .error {
  color: var(--color-danger);
  font-weight: 600;
}
</style>
