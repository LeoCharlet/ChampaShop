import { defineStore } from 'pinia'
import type { ComputedRef, Ref } from 'vue'

const THIRTY_DAYS_IN_SECONDS = 60 * 60 * 24 * 30

interface CompareStore {
  ids: ComputedRef<number[]>
  count: ComputedRef<number>
  isFull: ComputedRef<boolean>
  /** Dernier message à annoncer aux lecteurs d'écran (aria-live de la barre) */
  announcement: Ref<string>
  has: (id: number) => boolean
  toggle: (id: number) => boolean
  remove: (id: number) => void
  replace: (ids: number[], message?: string) => void
  announce: (message: string) => void
  clear: () => void
}

/**
 * Sélection du comparateur.
 *
 * Comme le panier : persistée dans un cookie (identifiants uniquement) pour être
 * connue dès le rendu serveur. Le cookie est relu avec parseCompareIds car
 * l'utilisateur peut le modifier : une valeur invalide donne une sélection vide.
 */
export const useCompareStore = defineStore('compare', (): CompareStore => {
  const cookie = useCookie<unknown>(COMPARE_COOKIE, {
    maxAge: THIRTY_DAYS_IN_SECONDS,
    sameSite: 'lax',
    path: '/',
    default: () => [],
  })

  const ids = computed<number[]>(() => parseCompareIds(cookie.value))
  const count = computed<number>(() => ids.value.length)
  const isFull = computed<boolean>(() => ids.value.length >= COMPARE_MAX)
  const announcement = ref('')

  /**
   * Vide puis remplit la région aria-live : sans ça, un même message répété
   * (deux refus de suite) ne serait pas relu par les lecteurs d'écran.
   */
  function announce(message: string): void {
    announcement.value = ''
    nextTick(() => {
      announcement.value = message
    })
  }

  function save(next: number[]): void {
    cookie.value = next
  }

  function has(id: number): boolean {
    return ids.value.includes(id)
  }

  /** Ajoute ou retire. Retourne false si l'ajout est refusé (comparateur plein). */
  function toggle(id: number): boolean {
    const wasSelected = has(id)
    const result = toggleCompare(ids.value, id)
    if (result.rejected) {
      announce(COMPARE_FULL_MESSAGE)
      return false
    }
    save(result.ids)
    announce(
      wasSelected
        ? `Produit retiré du comparateur (${result.ids.length}/${COMPARE_MAX}).`
        : `Produit ajouté au comparateur (${result.ids.length}/${COMPARE_MAX}).`,
    )
    return true
  }

  function remove(id: number): void {
    save(ids.value.filter((item) => item !== id))
    announce(`Produit retiré du comparateur (${ids.value.length}/${COMPARE_MAX}).`)
  }

  function replace(next: number[], message = 'Votre sélection a été remplacée.'): void {
    save(parseCompareIds(next))
    announce(message)
  }

  function clear(): void {
    save([])
    announce('Comparateur vidé.')
  }

  return { ids, count, isFull, announcement, has, toggle, remove, replace, clear, announce }
})
