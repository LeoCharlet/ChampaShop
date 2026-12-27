import type { Ref } from 'vue'

/**
 * Place le focus sur le titre de l'étape quand on y arrive depuis une autre page du
 * site. Pas au premier chargement : le lien « Aller au contenu » doit rester le
 * premier élément atteint avec Tab.
 */
export function useStepFocus(heading: Ref<HTMLElement | null>, enabled = true): void {
  const isFirstLoad = useNuxtApp().isHydrating
  onMounted(() => {
    if (enabled && !isFirstLoad) heading.value?.focus()
  })
}
