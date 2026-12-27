import type { Ref } from 'vue'

/**
 * Faux dans le HTML du serveur, vrai quand Vue a pris la main sur la page.
 * Avant cela, le navigateur enverrait lui-même un formulaire, sans notre code.
 */
export function useIsReady(): Readonly<Ref<boolean>> {
  const isReady = ref(false)
  onMounted(() => {
    isReady.value = true
  })
  return isReady
}
